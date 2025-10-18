@echo off
echo ========================================
echo  BDR Sales Tracker - Quick Save
echo ========================================
echo.

REM Add all changes
git add .

REM Prompt for commit message
set /p message="Enter save message (or press Enter for 'Quick save'): "
if "%message%"=="" set message=Quick save

REM Commit changes
git commit -m "%message%"

echo.
echo ========================================
echo  Changes saved successfully!
echo ========================================
echo.
echo To view your save history, run: git log
echo.
pause
