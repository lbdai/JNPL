# Use the official Python image.
# https://hub.docker.com/_/python
FROM python:3.12-slim

# Setting environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# Create a working directory
WORKDIR /app

# Install system dependencies (mysql client optional, if needed for direct DB access)
RUN apt-get update && apt-get install -y --no-install-recommends gcc && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the current directory contents into the container at /app
COPY app.py curriculum.py curriculum_n5.py seed.py roleplay.py bosses.py auth.py scoring.py kana.py sentences.py ./

# Expose the port the app runs on
EXPOSE 5000

# Run the application
CMD ["python", "app.py"]