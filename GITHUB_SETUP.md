# 🚀 GitHub Setup & Deployment Guide

## 📋 **Step-by-Step GitHub Setup**

### **1. Create GitHub Repository**

1. **Go to [GitHub.com](https://github.com)**
2. **Click "New repository"**
3. **Repository name**: `job-search-website` (or your preferred name)
4. **Description**: `A modern job search platform built with Django and vanilla JavaScript`
5. **Make it Public** (so others can see your work)
6. **Don't initialize** with README (we already have one)
7. **Click "Create repository"**

### **2. Connect Your Local Project**

```bash
# Add the remote origin (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/job-search-website.git

# Push your code to GitHub
git push -u origin main
```

### **3. Set Up GitHub Pages (Optional)**

If you want to show a static preview:
1. **Go to Settings → Pages**
2. **Source**: Deploy from a branch
3. **Branch**: main
4. **Folder**: / (root)

## 🌐 **Quick Deployment Options**

### **Option 1: Railway (Recommended - Free & Easy)**

1. **Go to [Railway.app](https://railway.app)**
2. **Sign in with GitHub**
3. **Click "New Project"**
4. **Select "Deploy from GitHub repo"**
5. **Choose your repository**
6. **Add environment variables**:
   ```
   DEBUG=False
   SECRET_KEY=your-secret-key
   ALLOWED_HOSTS=your-app-name.railway.app
   ```
7. **Deploy automatically**

### **Option 2: Heroku (Popular Platform)**

1. **Install Heroku CLI**:
   ```bash
   # Windows
   winget install Heroku.HerokuCLI
   ```
2. **Login to Heroku**:
   ```bash
   heroku login
   ```
3. **Create Heroku app**:
   ```bash
   heroku create your-job-website-name
   ```
4. **Add PostgreSQL**:
   ```bash
   heroku addons:create heroku-postgresql:mini
   ```
5. **Deploy**:
   ```bash
   git push heroku main
   ```

### **Option 3: PythonAnywhere (Python-Focused)**

1. **Sign up at [PythonAnywhere.com](https://www.pythonanywhere.com)**
2. **Go to "Web" tab**
3. **Add a new web app**
4. **Choose "Django"**
5. **Upload your code or clone from GitHub**
6. **Configure WSGI file**
7. **Set environment variables**

## 🔧 **Environment Variables Setup**

### **Required Variables**

```env
DEBUG=False
SECRET_KEY=your-super-secret-key-here
ALLOWED_HOSTS=your-domain.com,www.your-domain.com
DATABASE_URL=your-database-url
```

### **Email Configuration (Optional)**

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=your-email@gmail.com
```

## 📱 **Custom Domain Setup**

### **1. Get a Domain**
- **Namecheap**: Affordable domains
- **GoDaddy**: Popular choice
- **Google Domains**: Simple setup

### **2. Point DNS to Your Host**
- **A Record**: Point to your hosting IP
- **CNAME**: Point www to your domain

### **3. Update Settings**
```python
# settings.py
ALLOWED_HOSTS = ['your-domain.com', 'www.your-domain.com']
```

## 🎯 **GitHub Actions (Automatic Deployment)**

### **Set Up Secrets**

1. **Go to your repository Settings → Secrets and variables → Actions**
2. **Add these secrets**:

#### **For Railway:**
- `RAILWAY_SERVICE`: Your Railway service name
- `RAILWAY_TOKEN`: Your Railway token

#### **For Heroku:**
- `HEROKU_API_KEY`: Your Heroku API key
- `HEROKU_APP_NAME`: Your Heroku app name
- `HEROKU_EMAIL`: Your Heroku email

### **Automatic Deployment**

Once secrets are set up:
- **Every push to main branch** triggers automatic deployment
- **Tests run first** to ensure code quality
- **Deployment happens automatically** if tests pass

## 📊 **Monitoring Your Deployment**

### **Health Checks**

Your deployed app includes health check endpoints:
- `/health/` - Basic health status
- `/api/` - API status

### **Logs & Debugging**

```bash
# Heroku
heroku logs --tail

# Railway
railway logs

# PythonAnywhere
# Check the "Files" tab for log files
```

## 🚨 **Common Issues & Solutions**

### **1. Static Files Not Loading**
```bash
python manage.py collectstatic --noinput
```

### **2. Database Migration Errors**
```bash
python manage.py migrate --fake-initial
```

### **3. 500 Internal Server Error**
- Check environment variables
- Verify database connection
- Check application logs

### **4. CORS Issues**
```python
# settings.py
CORS_ALLOWED_ORIGINS = [
    "https://your-domain.com",
    "https://www.your-domain.com",
]
```

## 🎉 **Share Your Live Website!**

### **Update README.md**

Once deployed, update your README with the live link:

```markdown
## ✨ Live Demo

**🌐 Try the website live:** [https://your-app-name.railway.app](https://your-app-name.railway.app)
```

### **Social Media**

- **LinkedIn**: Share your project
- **Twitter**: Tweet about your deployment
- **Portfolio**: Add to your developer portfolio

## 📈 **Next Steps After Deployment**

1. **Test all functionality** on live site
2. **Set up monitoring** and error tracking
3. **Configure custom domain** and SSL
4. **Set up backups** for your database
5. **Monitor performance** and optimize
6. **Share with the community!**

## 🆘 **Need Help?**

- **GitHub Issues**: Report bugs in your repository
- **Stack Overflow**: Ask technical questions
- **Django Community**: Get Django-specific help
- **Hosting Support**: Contact your hosting provider

---

**🎯 Your Job Search Website is ready to go live!**

**🚀 Deploy it and share it with the world!**
