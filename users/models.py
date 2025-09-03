from django.contrib.auth.models import AbstractUser
from django.db import models
from django.core.validators import RegexValidator

class CustomUser(AbstractUser):
    """
    Custom user model extending Django's AbstractUser
    Supports both regular users and company administrators
    """
    USER_TYPE_CHOICES = [
        ('user', 'Regular User'),
        ('company_admin', 'Company Administrator'),
    ]
    
    # Basic fields
    email = models.EmailField(unique=True)
    phone_regex = RegexValidator(
        regex=r'^\+?1?\d{9,15}$',
        message="Phone number must be entered in the format: '+999999999'. Up to 15 digits allowed."
    )
    phone_number = models.CharField(validators=[phone_regex], max_length=17, blank=True)
    location = models.CharField(max_length=100, blank=True)
    bio = models.TextField(blank=True)
    
    # User type and company information
    user_type = models.CharField(max_length=20, choices=USER_TYPE_CHOICES, default='user')
    company_name = models.CharField(max_length=100, blank=True, null=True)
    company_description = models.TextField(blank=True)
    
    # Profile fields
    profile_picture = models.ImageField(upload_to='profile_pictures/', blank=True, null=True)
    resume = models.FileField(upload_to='resumes/', blank=True, null=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Email verification
    email_verified = models.BooleanField(default=False)
    email_verification_token = models.CharField(max_length=100, blank=True)
    
    class Meta:
        verbose_name = 'User'
        verbose_name_plural = 'Users'
    
    def __str__(self):
        if self.user_type == 'company_admin' and self.company_name:
            return f"{self.company_name} - {self.username}"
        return self.username
    
    @property
    def is_company_admin(self):
        return self.user_type == 'company_admin'
    
    @property
    def is_regular_user(self):
        return self.user_type == 'user'
    
    def get_full_name_or_company(self):
        if self.is_company_admin and self.company_name:
            return self.company_name
        return self.get_full_name() or self.username

class UserProfile(models.Model):
    """
    Extended profile information for users
    """
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='profile')
    
    # Professional information
    skills = models.JSONField(default=list, blank=True)
    experience_years = models.PositiveIntegerField(default=0)
    education = models.JSONField(default=list, blank=True)
    certifications = models.JSONField(default=list, blank=True)
    
    # Social links
    linkedin_url = models.URLField(blank=True)
    github_url = models.URLField(blank=True)
    portfolio_url = models.URLField(blank=True)
    
    # Preferences
    job_alerts = models.BooleanField(default=True)
    newsletter_subscription = models.BooleanField(default=False)
    
    # Privacy settings
    profile_public = models.BooleanField(default=True)
    show_contact_info = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'User Profile'
        verbose_name_plural = 'User Profiles'
    
    def __str__(self):
        return f"Profile for {self.user.username}"
    
    def get_skills_list(self):
        """Return skills as a list"""
        return self.skills if isinstance(self.skills, list) else []
    
    def add_skill(self, skill):
        """Add a skill to the user's skills list"""
        if skill not in self.skills:
            self.skills.append(skill)
            self.save()
    
    def remove_skill(self, skill):
        """Remove a skill from the user's skills list"""
        if skill in self.skills:
            self.skills.remove(skill)
            self.save()

class CompanyProfile(models.Model):
    """
    Extended company information for company administrators
    """
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='company_profile')
    
    # Company details
    industry = models.CharField(max_length=100, blank=True)
    company_size = models.CharField(max_length=50, blank=True)
    founded_year = models.PositiveIntegerField(blank=True, null=True)
    website = models.URLField(blank=True)
    
    # Company address
    address_line1 = models.CharField(max_length=255, blank=True)
    address_line2 = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=100, blank=True)
    state = models.CharField(max_length=100, blank=True)
    postal_code = models.CharField(max_length=20, blank=True)
    country = models.CharField(max_length=100, blank=True)
    
    # Company branding
    logo = models.ImageField(upload_to='company_logos/', blank=True, null=True)
    banner_image = models.ImageField(upload_to='company_banners/', blank=True, null=True)
    
    # Company culture and benefits
    company_culture = models.TextField(blank=True)
    benefits = models.JSONField(default=list, blank=True)
    
    # Verification
    company_verified = models.BooleanField(default=False)
    verification_documents = models.FileField(upload_to='verification_docs/', blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Company Profile'
        verbose_name_plural = 'Company Profiles'
    
    def __str__(self):
        return f"Company Profile for {self.user.company_name}"
    
    def get_full_address(self):
        """Return the complete company address"""
        address_parts = [self.address_line1, self.address_line2, self.city, self.state, self.postal_code, self.country]
        return ', '.join(filter(None, address_parts))
    
    def get_benefits_list(self):
        """Return benefits as a list"""
        return self.benefits if isinstance(self.benefits, list) else []
