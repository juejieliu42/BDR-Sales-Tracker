# BDR Sales Tracker - Backup Guide

## Your Code is Now Protected! 🎉

Your project has been saved using **Git version control** - the industry standard for protecting code.

---

## How to Save Your Work

### Method 1: Quick Save (Recommended)
**Double-click `save.bat`** in this folder
- This will save all your changes with a timestamp
- You can add a custom message or just press Enter for "Quick save"

### Method 2: Create a Full Backup
**Double-click `backup.bat`** in this folder
- Creates a complete copy of your project
- Saved to: `Desktop/BDR_Sales_Tracker_Backup_[timestamp]`
- Does NOT include large folders (node_modules, .venv)

---

## Using Git (Advanced)

### Save your changes:
```bash
git add .
git commit -m "Description of changes"
```

### View your save history:
```bash
git log
```

### Go back to a previous version:
```bash
git log                    # Find the commit ID you want
git checkout [commit-id]   # Go to that version
git checkout master        # Return to latest version
```

### View what changed:
```bash
git status                 # See what files changed
git diff                   # See exact changes
```

---

## What's Protected:

✅ **All your code files:**
- Frontend (React/Vite)
- Backend (Python/FastAPI)
- Database configuration
- All settings

✅ **Version history:**
- Every save creates a snapshot
- You can go back to any previous version
- Nothing is ever truly lost!

❌ **Not included in Git (too large):**
- node_modules (can be reinstalled with `npm install`)
- .venv (Python virtual environment)
- Build files

---

## Recovery Instructions

### If a file gets corrupted:
1. Right-click the file in File Explorer
2. Select "Restore previous versions"
3. Choose a version from before the corruption

### If you need an older version of the whole project:
1. Open Command Prompt in this folder
2. Run: `git log` to see all saves
3. Run: `git checkout [commit-id]` to go back
4. Run: `git checkout master` to return to latest

---

## Automatic Protection (OneDrive)

Since your project is in **OneDrive**, you have additional protection:
- OneDrive automatically syncs your files
- OneDrive keeps file version history (30 days)
- Access from any device with OneDrive

**To restore from OneDrive:**
1. Right-click any file
2. Choose "Version history"
3. Select the version you want

---

## Best Practices

**Save often:**
- Use `save.bat` after completing a feature
- Save before making major changes
- Save at the end of each work session

**Write good save messages:**
- ✅ "Added account alerts feature"
- ✅ "Fixed slow Analytics loading"
- ❌ "changes"
- ❌ "asdf"

**Create backups before major changes:**
- Run `backup.bat` before upgrading packages
- Create backup before refactoring large sections

---

## Your Current Status

✅ **Git initialized** - Your code is version controlled
✅ **Initial commit created** - First save point established
✅ **Backup scripts ready** - Easy backup tools available
✅ **OneDrive protection** - Cloud backup active

**You're all set!** Your code is now protected from corruption and data loss.

---

## Need Help?

If you accidentally delete something or make a mistake:
1. Don't panic! Git has everything saved
2. Run `git status` to see what changed
3. Run `git log` to see your save history
4. Ask for help if needed - recovery is usually simple!
