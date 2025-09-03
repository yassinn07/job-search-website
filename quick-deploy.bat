@echo off
echo 🚀 Job Search Website - Quick Deploy Setup
echo ==========================================

echo.
echo 📋 This script will help you prepare your project for deployment
echo.

echo 🔧 Running deployment preparation...
python deploy.py

echo.
echo 📚 Next steps:
echo 1. Go to GitHub.com and create a new repository
echo 2. Copy the repository URL
echo 3. Run: git remote add origin YOUR_REPOSITORY_URL
echo 4. Run: git push -u origin main
echo 5. Choose your deployment platform from DEPLOYMENT.md
echo.

echo 🎯 For Heroku deployment:
echo 1. Install Heroku CLI
echo 2. Run: heroku create your-app-name
echo 3. Run: git push heroku main
echo.

pause
