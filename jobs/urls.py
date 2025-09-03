from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'categories', views.JobCategoryViewSet)
router.register(r'jobs', views.JobViewSet)
router.register(r'requirements', views.JobRequirementViewSet)
router.register(r'applications', views.JobApplicationViewSet, basename='application')
router.register(r'saved-jobs', views.SavedJobViewSet, basename='savedjob')
router.register(r'alerts', views.JobAlertViewSet, basename='alert')

urlpatterns = [
    path('', include(router.urls)),
]
