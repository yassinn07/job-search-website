from django.contrib import admin
from .models import Job, JobCategory, JobRequirement, JobApplication, SavedJob, JobAlert

@admin.register(JobCategory)
class JobCategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'job_count', 'is_active', 'created_at')
    list_filter = ('is_active', 'created_at')
    search_fields = ('name', 'description')
    ordering = ('name',)
    prepopulated_fields = {'slug': ('name',)}
    
    fieldsets = (
        ('Basic Info', {'fields': ('name', 'slug', 'description')}),
        ('Styling', {'fields': ('icon', 'color')}),
        ('Settings', {'fields': ('is_active',)}),
        ('Timestamps', {'fields': ('created_at', 'updated_at')}),
    )
    
    readonly_fields = ('job_count', 'created_at', 'updated_at')

@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = ('title', 'company', 'category', 'status', 'experience_level', 'location', 'posted_date', 'application_count')
    list_filter = ('status', 'experience_level', 'employment_type', 'is_featured', 'is_remote', 'category', 'posted_date')
    search_fields = ('title', 'company__username', 'company__company_name', 'description', 'requirements')
    ordering = ('-posted_date',)
    list_per_page = 25
    
    fieldsets = (
        ('Basic Information', {'fields': ('title', 'slug', 'company', 'category')}),
        ('Job Details', {'fields': ('description', 'requirements', 'responsibilities', 'benefits')}),
        ('Job Specifications', {'fields': ('experience_level', 'employment_type', 'min_salary', 'max_salary', 'salary_currency', 'salary_period')}),
        ('Location & Remote', {'fields': ('location', 'is_remote', 'remote_type')}),
        ('Status & Visibility', {'fields': ('status', 'is_featured', 'is_urgent')}),
        ('Application Settings', {'fields': ('application_deadline', 'max_applications', 'application_count')}),
        ('Timing', {'fields': ('posted_date', 'updated_date', 'expires_at')}),
        ('SEO & Metadata', {'fields': ('meta_title', 'meta_description', 'keywords')}),
        ('Analytics', {'fields': ('views_count', 'applications_count', 'saved_count')}),
    )
    
    readonly_fields = ('slug', 'posted_date', 'updated_date', 'application_count', 'views_count', 'applications_count', 'saved_count')
    prepopulated_fields = {'slug': ('title',)}
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('company', 'category')

@admin.register(JobRequirement)
class JobRequirementAdmin(admin.ModelAdmin):
    list_display = ('title', 'job', 'requirement_type', 'is_required', 'priority', 'created_at')
    list_filter = ('requirement_type', 'is_required', 'priority', 'created_at')
    search_fields = ('title', 'description', 'job__title')
    ordering = ('job', 'priority', 'title')
    
    fieldsets = (
        ('Requirement Info', {'fields': ('job', 'requirement_type', 'title', 'description')}),
        ('Settings', {'fields': ('is_required', 'priority')}),
        ('Timestamps', {'fields': ('created_at',)}),
    )
    
    readonly_fields = ('created_at',)

@admin.register(JobApplication)
class JobApplicationAdmin(admin.ModelAdmin):
    list_display = ('applicant', 'job', 'status', 'applied_date', 'reviewed_date')
    list_filter = ('status', 'applied_date', 'reviewed_date')
    search_fields = ('applicant__username', 'applicant__email', 'job__title', 'cover_letter')
    ordering = ('-applied_date',)
    list_per_page = 25
    
    fieldsets = (
        ('Application Info', {'fields': ('job', 'applicant', 'cover_letter', 'resume', 'portfolio_url')}),
        ('Status', {'fields': ('status', 'status_notes')}),
        ('Timestamps', {'fields': ('applied_date', 'updated_date', 'reviewed_date')}),
        ('Communication', {'fields': ('employer_notes', 'applicant_notes')}),
        ('Interview', {'fields': ('interview_date', 'interview_location', 'interview_notes')}),
    )
    
    readonly_fields = ('applied_date', 'updated_date')
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('job', 'applicant')

@admin.register(SavedJob)
class SavedJobAdmin(admin.ModelAdmin):
    list_display = ('user', 'job', 'saved_date')
    list_filter = ('saved_date',)
    search_fields = ('user__username', 'job__title')
    ordering = ('-saved_date',)
    
    fieldsets = (
        ('Save Info', {'fields': ('user', 'job', 'notes')}),
        ('Timestamps', {'fields': ('saved_date',)}),
    )
    
    readonly_fields = ('saved_date',)

@admin.register(JobAlert)
class JobAlertAdmin(admin.ModelAdmin):
    list_display = ('user', 'name', 'is_active', 'frequency', 'last_sent', 'created_at')
    list_filter = ('is_active', 'frequency', 'created_at')
    search_fields = ('user__username', 'name', 'keywords')
    ordering = ('-created_at',)
    
    fieldsets = (
        ('Alert Info', {'fields': ('user', 'name')}),
        ('Search Criteria', {'fields': ('keywords', 'categories', 'experience_levels', 'locations', 'salary_min', 'salary_max')}),
        ('Alert Settings', {'fields': ('is_active', 'frequency', 'last_sent')}),
        ('Timestamps', {'fields': ('created_at', 'updated_at')}),
    )
    
    readonly_fields = ('created_at', 'updated_at')
    
    filter_horizontal = ('categories',)
