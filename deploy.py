#!/usr/bin/env python3
"""
Deployment script for Job Search Website
This script helps prepare the project for production deployment
"""

import os
import sys
import subprocess
import shutil
from pathlib import Path

def run_command(command, description):
    """Run a shell command and handle errors"""
    print(f"🔄 {description}...")
    try:
        result = subprocess.run(command, shell=True, check=True, capture_output=True, text=True)
        print(f"✅ {description} completed successfully")
        return result.stdout
    except subprocess.CalledProcessError as e:
        print(f"❌ {description} failed: {e}")
        print(f"Error output: {e.stderr}")
        return None

def check_python_version():
    """Check if Python version is compatible"""
    version = sys.version_info
    if version.major < 3 or (version.major == 3 and version.minor < 8):
        print("❌ Python 3.8+ is required")
        sys.exit(1)
    print(f"✅ Python {version.major}.{version.minor}.{version.micro} detected")

def create_env_file():
    """Create .env file with production settings"""
    env_content = """# Production Environment Variables
DEBUG=False
SECRET_KEY=your-super-secret-key-change-this-in-production
ALLOWED_HOSTS=your-domain.com,www.your-domain.com
DATABASE_URL=sqlite:///db.sqlite3

# Email Configuration (Gmail SMTP)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=your-email@gmail.com

# Static and Media Files
STATIC_ROOT=staticfiles/
MEDIA_ROOT=media/
"""
    
    env_file = Path('.env')
    if not env_file.exists():
        with open(env_file, 'w') as f:
            f.write(env_content)
        print("✅ Created .env file")
    else:
        print("ℹ️  .env file already exists")

def install_dependencies():
    """Install Python dependencies"""
    return run_command("pip install -r requirements.txt", "Installing dependencies")

def run_migrations():
    """Run Django database migrations"""
    return run_command("python manage.py migrate", "Running database migrations")

def collect_static():
    """Collect static files for production"""
    return run_command("python manage.py collectstatic --noinput", "Collecting static files")

def create_superuser():
    """Create a superuser account"""
    print("👤 Creating superuser account...")
    print("Please enter the following details:")
    
    username = input("Username: ").strip()
    email = input("Email: ").strip()
    
    if username and email:
        command = f"python manage.py createsuperuser --username {username} --email {email} --noinput"
        result = run_command(command, "Creating superuser")
        if result:
            print(f"✅ Superuser '{username}' created successfully")
            print("⚠️  You'll need to set a password manually using:")
            print(f"   python manage.py changepassword {username}")
    else:
        print("ℹ️  Skipping superuser creation")

def check_security():
    """Check for common security issues"""
    print("🔒 Checking security settings...")
    
    # Check if DEBUG is False in settings
    settings_file = Path('jobfinder/settings.py')
    if settings_file.exists():
        with open(settings_file, 'r') as f:
            content = f.read()
            if 'DEBUG = True' in content:
                print("⚠️  Warning: DEBUG is set to True in settings.py")
                print("   Set DEBUG = False for production")
            else:
                print("✅ DEBUG setting looks good")
    
    # Check if .env file exists
    if Path('.env').exists():
        print("✅ Environment variables file exists")
    else:
        print("⚠️  Warning: .env file not found")

def generate_secret_key():
    """Generate a new Django secret key"""
    import secrets
    secret_key = ''.join(secrets.choice('abcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*(-_=+)') for i in range(50))
    print(f"🔑 Generated new secret key: {secret_key}")
    print("   Add this to your .env file as SECRET_KEY")

def main():
    """Main deployment function"""
    print("🚀 Job Search Website - Deployment Script")
    print("=" * 50)
    
    # Check Python version
    check_python_version()
    
    # Create environment file
    create_env_file()
    
    # Install dependencies
    if not install_dependencies():
        print("❌ Failed to install dependencies. Exiting.")
        sys.exit(1)
    
    # Run migrations
    if not run_migrations():
        print("❌ Failed to run migrations. Exiting.")
        sys.exit(1)
    
    # Collect static files
    if not collect_static():
        print("❌ Failed to collect static files. Exiting.")
        sys.exit(1)
    
    # Security check
    check_security()
    
    # Generate secret key
    generate_secret_key()
    
    # Create superuser (optional)
    create_super = input("\n🤔 Would you like to create a superuser account? (y/n): ").lower().strip()
    if create_super in ['y', 'yes']:
        create_superuser()
    
    print("\n🎉 Deployment preparation completed!")
    print("\n📋 Next steps:")
    print("1. Update your .env file with real values")
    print("2. Set DEBUG=False in settings.py")
    print("3. Configure your web server (Gunicorn, uWSGI)")
    print("4. Set up your domain and SSL certificate")
    print("5. Test your deployment")
    
    print("\n🌐 For live deployment, consider:")
    print("   • Heroku (easy)")
    print("   • DigitalOcean (control)")
    print("   • PythonAnywhere (Python-focused)")
    print("   • Railway (modern)")

if __name__ == "__main__":
    main()
