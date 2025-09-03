# 🚀 Deployment Guide

This guide will help you deploy your Job Search Website to various hosting platforms.

## 🌐 Quick Deploy Options

### **Option 1: Heroku (Recommended for beginners)**

1. **Install Heroku CLI**
   ```bash
   # Windows
   winget install Heroku.HerokuCLI
   
   # macOS
   brew tap heroku/brew && brew install heroku
   
   # Linux
   curl https://cli-assets.heroku.com/install.sh | sh
   ```

2. **Login to Heroku**
   ```bash
   heroku login
   ```

3. **Create Heroku app**
   ```bash
   heroku create your-job-website-name
   ```

4. **Add PostgreSQL database**
   ```bash
   heroku addons:create heroku-postgresql:mini
   ```

5. **Set environment variables**
   ```bash
   heroku config:set DEBUG=False
   heroku config:set SECRET_KEY=your-secret-key
   heroku config:set ALLOWED_HOSTS=your-app-name.herokuapp.com
   ```

6. **Deploy**
   ```bash
   git add .
   git commit -m "Deploy to Heroku"
   git push heroku main
   ```

7. **Run migrations**
   ```bash
   heroku run python manage.py migrate
   ```

8. **Create superuser**
   ```bash
   heroku run python manage.py createsuperuser
   ```

### **Option 2: Railway (Modern & Easy)**

1. **Go to [Railway.app](https://railway.app)**
2. **Connect your GitHub repository**
3. **Add environment variables**
4. **Deploy automatically**

### **Option 3: PythonAnywhere**

1. **Sign up at [PythonAnywhere.com](https://www.pythonanywhere.com)**
2. **Upload your code or clone from GitHub**
3. **Set up virtual environment**
4. **Configure WSGI file**
5. **Deploy**

### **Option 4: DigitalOcean App Platform**

1. **Create account at [DigitalOcean](https://www.digitalocean.com)**
2. **Connect GitHub repository**
3. **Choose Python environment**
4. **Configure environment variables**
5. **Deploy**

## 🔧 Production Setup

### **1. Environment Variables**

Create a `.env` file with:

```env
DEBUG=False
SECRET_KEY=your-super-secret-key
ALLOWED_HOSTS=your-domain.com,www.your-domain.com
DATABASE_URL=your-database-url
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
```

### **2. Database Configuration**

For production, use PostgreSQL:

```python
# settings.py
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'your_db_name',
        'USER': 'your_db_user',
        'PASSWORD': 'your_db_password',
        'HOST': 'your_db_host',
        'PORT': '5432',
    }
}
```

### **3. Static Files**

```bash
python manage.py collectstatic --noinput
```

### **4. Security Settings**

```python
# settings.py
DEBUG = False
ALLOWED_HOSTS = ['your-domain.com', 'www.your-domain.com']
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
```

## 📱 Domain & SSL

### **Custom Domain Setup**

1. **Point DNS to your hosting provider**
2. **Add domain to your hosting platform**
3. **Update ALLOWED_HOSTS in settings**

### **SSL Certificate**

- **Heroku**: Automatic SSL
- **Railway**: Automatic SSL
- **DigitalOcean**: Let's Encrypt integration
- **Custom**: Use Let's Encrypt or Cloudflare

## 🚀 Performance Optimization

### **1. Database Optimization**

```python
# settings.py
DATABASES = {
    'default': {
        # ... your database config
        'OPTIONS': {
            'CONN_MAX_AGE': 60,
        }
    }
}
```

### **2. Caching**

```python
# settings.py
CACHES = {
    'default': {
        'BACKEND': 'django.core.cache.backends.redis.RedisCache',
        'LOCATION': 'redis://127.0.0.1:6379/1',
    }
}
```

### **3. Static Files CDN**

Use Cloudflare or AWS CloudFront for static files.

## 📊 Monitoring

### **Health Checks**

```python
# urls.py
from django_health_check import urls as health_check_urls

urlpatterns = [
    # ... your urls
    path('health/', include(health_check_urls)),
]
```

### **Error Tracking**

```python
# settings.py
import sentry_sdk
from sentry_sdk.integrations.django import DjangoIntegration

sentry_sdk.init(
    dsn="your-sentry-dsn",
    integrations=[DjangoIntegration()],
    traces_sample_rate=1.0,
    send_default_pii=True
)
```

## 🔍 Troubleshooting

### **Common Issues**

1. **Static files not loading**
   - Run `python manage.py collectstatic`
   - Check `STATIC_ROOT` setting

2. **Database connection errors**
   - Verify database credentials
   - Check database server status

3. **500 Internal Server Error**
   - Check logs: `heroku logs --tail`
   - Verify environment variables

4. **Migration errors**
   - Run `python manage.py migrate --fake-initial`
   - Check database schema

### **Logs & Debugging**

```bash
# Heroku
heroku logs --tail

# Railway
railway logs

# DigitalOcean
doctl apps logs your-app-id
```

## 📈 Scaling

### **Horizontal Scaling**

- **Load Balancers**: Use multiple app instances
- **Database**: Consider read replicas
- **Caching**: Redis for session and data caching

### **Vertical Scaling**

- **Memory**: Increase RAM allocation
- **CPU**: Upgrade to higher-tier plans
- **Storage**: Use external storage services

## 🎯 Next Steps

1. **Deploy to your chosen platform**
2. **Set up custom domain**
3. **Configure SSL certificate**
4. **Set up monitoring**
5. **Test all functionality**
6. **Share your live website!**

## 📞 Support

- **GitHub Issues**: Report bugs and request features
- **Documentation**: Check Django and hosting platform docs
- **Community**: Stack Overflow, Reddit r/django

---

**Happy Deploying! 🚀**
