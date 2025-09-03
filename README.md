# 🚀 Job Search Website

A modern, full-stack job search platform built with Django and vanilla JavaScript. Features a responsive design, user authentication, job management, and real-time search capabilities.

## ✨ Live Demo

**🌐 Try the website live:** [Job Search Website Demo](https://your-deployment-url.com)

## 🎯 Features

### 👥 **User Features**
- **User Registration & Authentication**: Secure signup/login system
- **Job Search & Filtering**: Search jobs by title, experience, location
- **Job Details**: Comprehensive job information with company details
- **Save Jobs**: Bookmark favorite jobs for later
- **Apply for Jobs**: Submit applications with resume upload
- **Profile Management**: Update personal information and resume
- **Application Tracking**: View status of submitted applications

### 🏢 **Company Admin Features**
- **Company Registration**: Special admin accounts for companies
- **Job Management**: Create, edit, delete, and manage job postings
- **Job Status Control**: Toggle jobs between active/inactive
- **Dashboard Analytics**: View job statistics and performance
- **Application Review**: Review and manage job applications

### 🎨 **Design & UX**
- **Responsive Design**: Works perfectly on all devices
- **Modern UI/UX**: Clean, intuitive interface with smooth animations
- **Real-time Validation**: Instant feedback on form inputs
- **Dynamic Content**: No page reloads for better user experience
- **Professional Styling**: Modern gradients and professional color scheme

## 🛠️ Technology Stack

### **Backend**
- **Django 4.2.7**: Robust Python web framework
- **Django REST Framework**: API development and authentication
- **SQLite/PostgreSQL**: Database support
- **Custom User Model**: Flexible user management system

### **Frontend**
- **Vanilla JavaScript**: No frameworks, pure ES6+ code
- **HTML5 & CSS3**: Semantic markup and modern styling
- **Responsive Design**: Mobile-first approach
- **AJAX Integration**: Smooth data loading and updates

### **Features**
- **Token Authentication**: Secure API access
- **File Upload**: Resume and document handling
- **Email Integration**: Contact form and notifications
- **Search & Filtering**: Advanced job discovery
- **Role-based Access**: Secure user permissions

## 🚀 Quick Start

### **Prerequisites**
- Python 3.8+
- pip
- Git

### **Installation**

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/job-search-website.git
   cd job-search-website
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Run migrations**
   ```bash
   python manage.py migrate
   ```

5. **Create superuser (optional)**
   ```bash
   python manage.py createsuperuser
   ```

6. **Run the development server**
   ```bash
   python manage.py runserver
   ```

7. **Open your browser**
   Navigate to `http://127.0.0.1:8000/`

## 📱 Usage Guide

### **For Job Seekers**
1. **Sign Up**: Create a new account
2. **Browse Jobs**: Use search and filters to find opportunities
3. **Save Jobs**: Bookmark interesting positions
4. **Apply**: Submit applications with your resume
5. **Track**: Monitor application status

### **For Companies**
1. **Company Registration**: Sign up as a company admin
2. **Post Jobs**: Create detailed job listings
3. **Manage**: Edit, delete, or toggle job status
4. **Review**: Check incoming applications
5. **Analytics**: Monitor job performance

## 🔧 Configuration

### **Environment Variables**
Create a `.env` file in the project root:

```env
DEBUG=True
SECRET_KEY=your-secret-key-here
DATABASE_URL=sqlite:///db.sqlite3
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=your-email@gmail.com
```

### **Database Configuration**
The project supports both SQLite (development) and PostgreSQL (production):

```python
# settings.py
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}
```

## 📁 Project Structure

```
job-search-website/
├── jobfinder/                 # Django project settings
├── users/                     # User management app
├── jobs/                      # Job management app
├── applications/              # Job applications app
├── templates/                 # HTML templates
├── static/                    # CSS, JavaScript, images
│   ├── css/
│   ├── js/
│   └── images/
├── media/                     # User uploads
├── requirements.txt           # Python dependencies
├── manage.py                  # Django management
└── README.md                  # This file
```

## 🌐 Deployment

### **Local Development**
```bash
python manage.py runserver
```

### **Production Deployment**
1. **Set DEBUG=False** in settings
2. **Configure production database**
3. **Set up static file serving**
4. **Configure email settings**
5. **Use production web server (Gunicorn, uWSGI)**

### **Recommended Hosting Platforms**
- **Heroku**: Easy deployment with PostgreSQL
- **DigitalOcean**: VPS with full control
- **PythonAnywhere**: Python-focused hosting
- **Railway**: Modern deployment platform

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Django Community**: For the amazing web framework
- **CSS Grid & Flexbox**: For modern layout capabilities
- **Vanilla JavaScript**: For framework-free development
- **Open Source Community**: For inspiration and tools

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/job-search-website/issues)
- **Email**: your-email@example.com
- **Documentation**: [Project Wiki](https://github.com/yourusername/job-search-website/wiki)

## 🎉 Show Your Support

If you find this project helpful, please give it a ⭐️ star on GitHub!

---

**Built with ❤️ using Django and Vanilla JavaScript**
