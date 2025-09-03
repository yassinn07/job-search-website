"""
URL configuration for jobfinder project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import TemplateView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('jobs.urls')),
    path('api/', include('users.urls')),
    # Serve the frontend HTML files
    path('', TemplateView.as_view(template_name='index.html'), name='index'),
    path('signup/', TemplateView.as_view(template_name='signup.html'), name='signup'),
    path('login/', TemplateView.as_view(template_name='login.html'), name='login'),
    path('jobs/', TemplateView.as_view(template_name='jobs.html'), name='jobs'),
    path('job-detail/', TemplateView.as_view(template_name='job-detail.html'), name='job-detail'),
    path('company-dashboard/', TemplateView.as_view(template_name='company-dashboard.html'), name='company-dashboard'),
    path('user-dashboard/', TemplateView.as_view(template_name='user-dashboard.html'), name='user-dashboard'),
    path('about/', TemplateView.as_view(template_name='about.html'), name='about'),
    path('contact/', TemplateView.as_view(template_name='contact.html'), name='contact'),
    path('saved-jobs/', TemplateView.as_view(template_name='saved-jobs.html'), name='saved-jobs'),
]

# Serve static and media files in development
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Serve frontend files for all other routes (SPA support)
urlpatterns += [
    path('<path:path>', TemplateView.as_view(template_name='index.html')),
]
