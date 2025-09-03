from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils.text import slugify
from django.utils import timezone

User = get_user_model()

class JobCategory(models.Model):
    """
    Job categories for organizing jobs
    """
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=100, unique=True, blank=True)
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=50, blank=True)  # FontAwesome icon class
    color = models.CharField(max_length=7, default='#007bff')  # Hex color code
    
    # Category metadata
    job_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Job Category'
        verbose_name_plural = 'Job Categories'
        ordering = ['name']
    
    def __str__(self):
        return self.name
    
    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)
    
    def update_job_count(self):
        """Update the job count for this category"""
        self.job_count = self.jobs.filter(status='open').count()
        self.save()

class Job(models.Model):
    """
    Job posting model
    """
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('closed', 'Closed'),
        ('draft', 'Draft'),
        ('expired', 'Expired'),
    ]
    
    EXPERIENCE_CHOICES = [
        ('entry', 'Entry Level'),
        ('mid', 'Mid Level'),
        ('senior', 'Senior Level'),
        ('executive', 'Executive Level'),
    ]
    
    EMPLOYMENT_TYPE_CHOICES = [
        ('full_time', 'Full Time'),
        ('part_time', 'Part Time'),
        ('contract', 'Contract'),
        ('internship', 'Internship'),
        ('freelance', 'Freelance'),
    ]
    
    # Basic job information
    title = models.CharField(max_length=200)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    company = models.ForeignKey(User, on_delete=models.CASCADE, related_name='posted_jobs')
    category = models.ForeignKey(JobCategory, on_delete=models.SET_NULL, null=True, blank=True, related_name='jobs')
    
    # Job details
    description = models.TextField()
    requirements = models.TextField()
    responsibilities = models.TextField(blank=True)
    benefits = models.TextField(blank=True)
    
    # Job specifications
    experience_level = models.CharField(max_length=20, choices=EXPERIENCE_CHOICES)
    employment_type = models.CharField(max_length=20, choices=EMPLOYMENT_TYPE_CHOICES, default='full_time')
    min_salary = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    max_salary = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    salary_currency = models.CharField(max_length=3, default='USD')
    salary_period = models.CharField(max_length=20, default='yearly')  # yearly, monthly, hourly
    
    # Location and remote work
    location = models.CharField(max_length=200)
    is_remote = models.BooleanField(default=False)
    remote_type = models.CharField(max_length=20, blank=True)  # fully_remote, hybrid, on_site
    
    # Job status and visibility
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    is_featured = models.BooleanField(default=False)
    is_urgent = models.BooleanField(default=False)
    
    # Application settings
    application_deadline = models.DateTimeField(null=True, blank=True)
    max_applications = models.PositiveIntegerField(null=True, blank=True)
    application_count = models.PositiveIntegerField(default=0)
    
    # Timestamps
    posted_date = models.DateTimeField(auto_now_add=True)
    updated_date = models.DateTimeField(auto_now=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    
    # SEO and metadata
    meta_title = models.CharField(max_length=200, blank=True)
    meta_description = models.TextField(blank=True)
    keywords = models.CharField(max_length=500, blank=True)
    
    # Analytics
    views_count = models.PositiveIntegerField(default=0)
    applications_count = models.PositiveIntegerField(default=0)
    saved_count = models.PositiveIntegerField(default=0)
    
    class Meta:
        verbose_name = 'Job'
        verbose_name_plural = 'Jobs'
        ordering = ['-posted_date']
        indexes = [
            models.Index(fields=['status', 'posted_date']),
            models.Index(fields=['company', 'status']),
            models.Index(fields=['category', 'status']),
            models.Index(fields=['experience_level', 'status']),
            models.Index(fields=['location', 'status']),
        ]
    
    def __str__(self):
        return f"{self.title} at {self.company.company_name or self.company.username}"
    
    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(f"{self.title}-{self.company.company_name or self.company.username}")
        
        # Auto-generate meta fields if not provided
        if not self.meta_title:
            self.meta_title = f"{self.title} at {self.company.company_name or self.company.username}"
        if not self.meta_description:
            self.meta_description = self.description[:160] + "..." if len(self.description) > 160 else self.description
        
        super().save(*args, **kwargs)
        
        # Update category job count
        if self.category:
            self.category.update_job_count()
    
    @property
    def salary_range(self):
        """Return formatted salary range"""
        if self.min_salary and self.max_salary:
            return f"${self.min_salary:,.0f} - ${self.max_salary:,.0f}"
        elif self.min_salary:
            return f"${self.min_salary:,.0f}+"
        elif self.max_salary:
            return f"Up to ${self.max_salary:,.0f}"
        return "Salary not specified"
    
    @property
    def is_active(self):
        """Check if job is currently active"""
        if self.status != 'open':
            return False
        if self.expires_at and self.expires_at < timezone.now():
            return False
        if self.max_applications and self.application_count >= self.max_applications:
            return False
        return True
    
    def increment_views(self):
        """Increment view count"""
        self.views_count += 1
        self.save(update_fields=['views_count'])
    
    def increment_applications(self):
        """Increment application count"""
        self.applications_count += 1
        self.save(update_fields=['applications_count'])
    
    def increment_saved(self):
        """Increment saved count"""
        self.saved_count += 1
        self.save(update_fields=['saved_count'])
    
    def decrement_saved(self):
        """Decrement saved count"""
        if self.saved_count > 0:
            self.saved_count -= 1
            self.save(update_fields=['saved_count'])

class JobRequirement(models.Model):
    """
    Detailed job requirements
    """
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='detailed_requirements')
    requirement_type = models.CharField(max_length=50)  # skill, education, certification, experience
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    is_required = models.BooleanField(default=True)
    priority = models.PositiveIntegerField(default=1)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = 'Job Requirement'
        verbose_name_plural = 'Job Requirements'
        ordering = ['priority', 'title']
    
    def __str__(self):
        return f"{self.title} for {self.job.title}"

class JobApplication(models.Model):
    """
    Job application model
    """
    STATUS_CHOICES = [
        ('pending', 'Pending Review'),
        ('reviewed', 'Reviewed'),
        ('shortlisted', 'Shortlisted'),
        ('interviewed', 'Interviewed'),
        ('offered', 'Job Offered'),
        ('rejected', 'Rejected'),
        ('withdrawn', 'Withdrawn'),
    ]
    
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='applications')
    applicant = models.ForeignKey(User, on_delete=models.CASCADE, related_name='job_applications')
    
    # Application details
    cover_letter = models.TextField(blank=True)
    resume = models.FileField(upload_to='applications/resumes/')
    portfolio_url = models.URLField(blank=True)
    
    # Application status
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    status_notes = models.TextField(blank=True)
    
    # Timestamps
    applied_date = models.DateTimeField(auto_now_add=True)
    updated_date = models.DateTimeField(auto_now=True)
    reviewed_date = models.DateTimeField(null=True, blank=True)
    
    # Communication
    employer_notes = models.TextField(blank=True)
    applicant_notes = models.TextField(blank=True)
    
    # Interview scheduling
    interview_date = models.DateTimeField(null=True, blank=True)
    interview_location = models.CharField(max_length=200, blank=True)
    interview_notes = models.TextField(blank=True)
    
    class Meta:
        verbose_name = 'Job Application'
        verbose_name_plural = 'Job Applications'
        ordering = ['-applied_date']
        unique_together = ['job', 'applicant']
        indexes = [
            models.Index(fields=['job', 'status']),
            models.Index(fields=['applicant', 'status']),
            models.Index(fields=['status', 'applied_date']),
        ]
    
    def __str__(self):
        return f"{self.applicant.username} applied for {self.job.title}"
    
    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        
        # Increment job application count if this is a new application
        if is_new:
            self.job.increment_applications()
    
    def update_status(self, new_status, notes=''):
        """Update application status with notes"""
        self.status = new_status
        self.status_notes = notes
        self.updated_date = timezone.now()
        
        if new_status == 'reviewed':
            self.reviewed_date = timezone.now()
        
        self.save()

class SavedJob(models.Model):
    """
    Jobs saved by users for later review
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='saved_jobs')
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='saved_by_users')
    saved_date = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True)
    
    class Meta:
        verbose_name = 'Saved Job'
        verbose_name_plural = 'Saved Jobs'
        unique_together = ['user', 'job']
        ordering = ['-saved_date']
    
    def __str__(self):
        return f"{self.user.username} saved {self.job.title}"
    
    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        
        # Increment/decrement job saved count
        if is_new:
            self.job.increment_saved()
        else:
            # This is an update, not a new save
            pass
    
    def delete(self, *args, **kwargs):
        # Decrement job saved count when unsaving
        self.job.decrement_saved()
        super().delete(*args, **kwargs)

class JobAlert(models.Model):
    """
    Job alerts for users based on their preferences
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='job_alerts')
    name = models.CharField(max_length=100)
    
    # Search criteria
    keywords = models.CharField(max_length=500, blank=True)
    categories = models.ManyToManyField(JobCategory, blank=True)
    experience_levels = models.JSONField(default=list, blank=True)
    locations = models.JSONField(default=list, blank=True)
    salary_min = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    salary_max = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    
    # Alert settings
    is_active = models.BooleanField(default=True)
    frequency = models.CharField(max_length=20, default='daily')  # daily, weekly, monthly
    last_sent = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Job Alert'
        verbose_name_plural = 'Job Alerts'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Job Alert: {self.name} for {self.user.username}"
    
    def get_matching_jobs(self):
        """Get jobs that match this alert's criteria"""
        
        jobs = Job.objects.filter(status='open')
        
        if self.keywords:
            jobs = jobs.filter(
                models.Q(title__icontains=self.keywords) |
                models.Q(description__icontains=self.keywords) |
                models.Q(requirements__icontains=self.keywords)
            )
        
        if self.categories.exists():
            jobs = jobs.filter(category__in=self.categories.all())
        
        if self.experience_levels:
            jobs = jobs.filter(experience_level__in=self.experience_levels)
        
        if self.locations:
            jobs = jobs.filter(location__in=self.locations)
        
        if self.salary_min:
            jobs = jobs.filter(max_salary__gte=self.salary_min)
        
        if self.salary_max:
            jobs = jobs.filter(min_salary__lte=self.salary_max)
        
        return jobs.order_by('-posted_date')
