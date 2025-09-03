from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'users', views.UserViewSet)
router.register(r'profiles', views.UserProfileViewSet, basename='profile')
router.register(r'company-profiles', views.CompanyProfileViewSet, basename='companyprofile')

urlpatterns = [
    path('', include(router.urls)),
]
