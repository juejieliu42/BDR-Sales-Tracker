@echo off
echo Creating backup of BDR Sales Tracker...

REM Create backup directory with timestamp
set timestamp=%date:~-4,4%%date:~-10,2%%date:~-7,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set timestamp=%timestamp: =0%
set backup_dir=..\BDR_Sales_Tracker_Backup_%timestamp%

echo Backup directory: %backup_dir%

REM Create the backup directory
mkdir "%backup_dir%"

REM Copy all files except node_modules, .venv, and __pycache__
echo Copying files...
xcopy /E /I /H /Y /EXCLUDE:backup_exclude.txt . "%backup_dir%"

echo.
echo Backup completed successfully!
echo Location: %backup_dir%
echo.
pause
