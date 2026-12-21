# -*- coding: utf-8 -*-
"""Account authentication helpers: validation, password hashing, DB sessions."""

import re
import secrets
from datetime import datetime, timedelta

from werkzeug.security import check_password_hash, generate_password_hash

USERNAME_RE = re.compile(r"^[A-Za-z0-9_.]{3,30}$")
SESSION_DAYS = 30
MIN_PASSWORD = 6
MAX_PASSWORD = 128


class AuthError(ValueError):
    """Validation error carrying an HTTP status code."""

    def __init__(self, message, status=400):
        super().__init__(message)
        self.message = message
        self.status = status


def validate_username(username):
    value = str(username or "").strip()
    if not USERNAME_RE.match(value):
        raise AuthError(
            "Tên đăng nhập cần 3–30 ký tự, chỉ gồm chữ không dấu, số, dấu chấm hoặc gạch dưới."
        )
    return value


def validate_password(password, confirm=None):
    value = str(password or "")
    if len(value) < MIN_PASSWORD:
        raise AuthError(f"Mật khẩu cần ít nhất {MIN_PASSWORD} ký tự.")
    if len(value) > MAX_PASSWORD:
        raise AuthError("Mật khẩu quá dài.")
    if confirm is not None and value != str(confirm):
        raise AuthError("Mật khẩu nhập lại không khớp.")
    return value


def validate_display_name(display_name, fallback):
    value = str(display_name or "").strip()
    if not value:
        return fallback
    if len(value) > 40:
        raise AuthError("Tên hiển thị tối đa 40 ký tự.")
    return value


def hash_password(password):
    return generate_password_hash(password)


def verify_password(password_hash, password):
    if not password_hash:
        return False
    try:
        return check_password_hash(password_hash, password)
    except (ValueError, TypeError):
        return False


def create_session(cur, user_id):
    """Insert a new 30-day session token and return (token, expires_at)."""
    token = secrets.token_urlsafe(32)
    expires = datetime.now() + timedelta(days=SESSION_DAYS)
    cur.execute(
        "INSERT INTO user_sessions (user_id, token, expires_at) VALUES (%s, %s, %s)",
        (user_id, token, expires.strftime("%Y-%m-%d %H:%M:%S")),
    )
    return token, expires


def extract_token(req):
    header = req.headers.get("Authorization", "")
    if header.lower().startswith("bearer "):
        return header[7:].strip()
    return req.headers.get("X-Auth-Token", "").strip()


def user_row_to_dict(row):
    """Convert a (id, username, display_name, created_at) row to a dict."""
    if not row:
        return None
    return {
        "id": row[0],
        "username": row[1],
        "display_name": row[2] or row[1],
        "created_at": row[3].strftime("%Y-%m-%dT%H:%M:%S") if row[3] else None,
    }
