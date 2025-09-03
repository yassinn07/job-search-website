from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser, UserProfile, CompanyProfile

@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    list_display = ('username', 'email', 'user_type', 'company_name', 'is_active', 'date_joined')
    list_filter = ('user_type', 'is_active', 'is_staff', 'is_superuser', 'date_joined')
    search_fields = ('username', 'email', 'first_name', 'last_name', 'company_name')
    ordering = ('-date_joined',)
    
    fieldsets = (
        (None, {'fields': ('username', 'password')}),
        ('Personal info', {'fields': ('first_name', 'last_name', 'email', 'phone_number', 'location', 'bio')}),
        ('User Type & Company', {'fields': ('user_type', 'company_name', 'company_description')}),
        ('Profile Files', {'fields': ('profile_picture', 'resume')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
        ('Email Verification', {'fields': ('email_verified', 'email_verification_token')}),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('username', 'email', 'password1', 'password2', 'user_type', 'company_name'),
        }),
    )
    
    readonly_fields = ('date_joined', 'last_login')

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'experience_years', 'profile_public', 'job_alerts', 'created_at')
    list_filter = ('profile_public', 'job_alerts', 'newsletter_subscription', 'created_at')
    search_fields = ('user__username', 'user__email', 'user__first_name', 'user__last_name')
    ordering = ('-created_at',)
    
    fieldsets = (
        ('User', {'fields': ('user',)}),
        ('Professional Info', {'fields': ('skills', 'experience_years', 'education', 'certifications')}),
        ('Social Links', {'fields': ('linkedin_url', 'github_url', 'portfolio_url')}),
        ('Preferences', {'fields': ('job_alerts', 'newsletter_subscription')}),
        ('Privacy', {'fields': ('profile_public', 'show_contact_info')}),
        ('Timestamps', {'fields': ('created_at', 'updated_at')}),
    )
    
    readonly_fields = ('created_at', 'updated_at')

@admin.register(CompanyProfile)
class CompanyProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'industry', 'company_size', 'company_verified', 'created_at')
    list_filter = ('company_verified', 'industry', 'company_size', 'created_at')
    search_fields = ('user__company_name', 'user__username', 'industry', 'city', 'state')
    ordering = ('-created_at',)
    
    fieldsets = (
        ('Company', {'fields': ('user',)}),
        ('Company Details', {'fields': ('industry', 'company_size', 'founded_year', 'website')}),
        ('Address', {'fields': ('address_line1', 'address_line2', 'city', 'state', 'postal_code', 'country')}),
        ('Branding', {'fields': ('logo', 'banner_image')}),
        ('Culture & Benefits', {'fields': ('company_culture', 'benefits')}),
        ('Verification', {'fields': ('company_verified', 'verification_documents')}),
        ('Timestamps', {'fields': ('created_at', 'updated_at')}),
    )
    
    readonly_fields = ('created_at', 'updated_at')
