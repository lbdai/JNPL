@echo off
echo ==========================================
echo JPNL - Japanese N5 Learning App Setup
echo ==========================================

echo.
echo Step 1: Install Python dependencies
cd D:\Project\JPNL\backend
python -m pip install flask flask-cors pymysql gunicorn
if errorlevel 1 (
    echo Error installing Python packages
    pause
    exit /b 1
)
echo.

echo Step 2: Initialize MySQL database
echo Make sure MySQL is running first
echo Create database 'jpnl' and user 'jpnl_user' with password 'jpnlpass'
echo.
echo You can use XAMPP or MySQL Workbench to do this.
pause

echo.
echo Step 3: Initialize database tables and sample data
cd D:\Project\JPNL\backend
python init_db.py
if errorlevel 1 (
    echo Error initializing database
    pause
    exit /b 1
)
echo.

echo Step 4: Start the backend server
echo The server will run on http://localhost:5000
echo Press Ctrl+C to stop it later
echo.
cd D:\Project\JPNL\backend
python app.py

echo.
echo ==========================================
echo Setup complete! App is running.
echo ==========================================