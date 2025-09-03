from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import CustomUser, UserProfile, CompanyProfile

@receiver(post_save, sender=CustomUser)
def create_user_profile(sender, instance, created, **kwargs):
    """Create user profile when a new user is created"""
    if created:
        UserProfile.objects.create(user=instance)
        
        # Create company profile if user is company admin
        if instance.user_type == 'company_admin':
            CompanyProfile.objects.create(user=instance)

@receiver(post_save, sender=CustomUser)
def save_user_profile(sender, instance, **kwargs):
    """Save user profile when user is saved"""
    try:
        instance.profile.save()
    except UserProfile.DoesNotExist:
        UserProfile.objects.create(user=instance)
    
    # Save company profile if user is company admin
    if instance.user_type == 'company_admin':
        try:
            instance.company_profile.save()
        except CompanyProfile.DoesNotExist:
            CompanyProfile.objects.create(user=instance)
