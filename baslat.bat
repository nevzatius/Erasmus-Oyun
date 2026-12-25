@echo off
cd /d "%~dp0docs"
start "" http://localhost:5191
python -m http.server 5191 --bind 127.0.0.1
