@echo off
cd /d "%~dp0"
node mulai.mjs
if errorlevel 1 pause
