from rest_framework import serializers
from .models import Job, JobCategory, JobRequirement, JobApplication, SavedJob, JobAlert
from users.models import CustomUser

class UserSerializer(serializers.ModelSerializer):
    """Serializer for user information in job listings"""
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'company_name', 'company_description']

class JobCategorySerializer(serializers.ModelSerializer):
    """Serializer for job categories"""
    class Meta:
        model = JobCategory
        fields = ['id', 'name', 'slug', 'description', 'icon', 'color', 'job_count', 'is_active']

class JobRequirementSerializer(serializers.ModelSerializer):
    """Serializer for job requirements"""
    class Meta:
        model = JobRequirement
        fields = ['id', 'requirement_type', 'title', 'description', 'is_required', 'priority']

class JobSerializer(serializers.ModelSerializer):
    """Serializer for job listings"""
    company = UserSerializer(read_only=True)
    category = JobCategorySerializer(read_only=True)
    requirements_list = JobRequirementSerializer(source='detailed_requirements', many=True, read_only=True)
    salary_range = serializers.ReadOnlyField()
    is_active = serializers.ReadOnlyField()
    
    class Meta:
        model = Job
        fields = [
            'id', 'title', 'slug', 'company', 'category', 'description', 'requirements',
            'responsibilities', 'benefits', 'experience_level', 'employment_type',
            'min_salary', 'max_salary', 'salary_currency', 'salary_period',
            'salary_range', 'location', 'is_remote', 'remote_type', 'status',
            'is_featured', 'is_urgent', 'application_deadline', 'max_applications',
            'application_count', 'posted_date', 'updated_date', 'expires_at',
            'meta_title', 'meta_description', 'keywords', 'views_count',
            'applications_count', 'saved_count', 'is_active', 'requirements_list'
        ]
        read_only_fields = [
            'slug', 'posted_date', 'updated_date', 'application_count',
            'views_count', 'applications_count', 'saved_count'
        ]

class JobCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating new jobs"""
    class Meta:
        model = Job
        fields = [
            'title', 'category', 'description', 'requirements', 'responsibilities',
            'benefits', 'experience_level', 'employment_type', 'min_salary',
            'max_salary', 'salary_currency', 'salary_period', 'location',
            'is_remote', 'remote_type', 'application_deadline', 'max_applications'
        ]
    
    def validate(self, data):
        """Validate job data"""
        if data.get('min_salary') and data.get('max_salary'):
            if data['min_salary'] > data['max_salary']:
                raise serializers.ValidationError("Minimum salary cannot be greater than maximum salary")
        
        if data.get('application_deadline'):
            from django.utils import timezone
            if data['application_deadline'] <= timezone.now():
                raise serializers.ValidationError("Application deadline must be in the future")
        
        return data
    
    def create(self, validated_data):
        """Create a new job with the current user as company"""
        validated_data['company'] = self.context['request'].user
        return super().create(validated_data)

class JobUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating jobs"""
    class Meta:
        model = Job
        fields = [
            'title', 'category', 'description', 'requirements', 'responsibilities',
            'benefits', 'experience_level', 'employment_type', 'min_salary',
            'max_salary', 'salary_currency', 'salary_period', 'location',
            'is_remote', 'remote_type', 'status', 'application_deadline',
            'max_applications', 'is_featured', 'is_urgent'
        ]
    
    def validate(self, data):
        """Validate job update data"""
        if data.get('min_salary') and data.get('max_salary'):
            if data['min_salary'] > data['max_salary']:
                raise serializers.ValidationError("Minimum salary cannot be greater than maximum salary")
        
        return data

class JobApplicationSerializer(serializers.ModelSerializer):
    """Serializer for job applications"""
    job = JobSerializer(read_only=True)
    applicant = UserSerializer(read_only=True)
    
    class Meta:
        model = JobApplication
        fields = [
            'id', 'job', 'applicant', 'cover_letter', 'resume', 'portfolio_url',
            'status', 'status_notes', 'applied_date', 'updated_date', 'reviewed_date',
            'employer_notes', 'applicant_notes', 'interview_date', 'interview_location',
            'interview_notes'
        ]
        read_only_fields = ['job', 'applicant', 'applied_date', 'updated_date']

class JobApplicationCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating job applications"""
    class Meta:
        model = JobApplication
        fields = ['job', 'cover_letter', 'resume', 'portfolio_url']
    
    def validate(self, data):
        """Validate application data"""
        job = data['job']
        user = self.context['request'].user
        
        # Check if user has already applied
        if JobApplication.objects.filter(job=job, applicant=user).exists():
            raise serializers.ValidationError("You have already applied for this job")
        
        # Check if job is open for applications
        if job.status != 'open':
            raise serializers.ValidationError("This job is not open for applications")
        
        # Check if job has reached maximum applications
        if job.max_applications and job.application_count >= job.max_applications:
            raise serializers.ValidationError("This job has reached the maximum number of applications")
        
        # Check if application deadline has passed
        if job.application_deadline:
            from django.utils import timezone
            if job.application_deadline <= timezone.now():
                raise serializers.ValidationError("Application deadline has passed")
        
        return data
    
    def create(self, validated_data):
        """Create a new job application with the current user as applicant"""
        validated_data['applicant'] = self.context['request'].user
        return super().create(validated_data)

class JobApplicationUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating job applications (employer use)"""
    class Meta:
        model = JobApplication
        fields = [
            'status', 'status_notes', 'employer_notes', 'interview_date',
            'interview_location', 'interview_notes'
        ]

class SavedJobSerializer(serializers.ModelSerializer):
    """Serializer for saved jobs"""
    job = JobSerializer(read_only=True)
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = SavedJob
        fields = ['id', 'job', 'user', 'saved_date', 'notes']
        read_only_fields = ['user', 'saved_date']

class SavedJobCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating saved jobs"""
    class Meta:
        model = SavedJob
        fields = ['job', 'notes']
    
    def validate(self, data):
        """Validate saved job data"""
        job = data['job']
        user = self.context['request'].user
        
        # Check if user has already saved this job
        if SavedJob.objects.filter(job=job, user=user).exists():
            raise serializers.ValidationError("You have already saved this job")
        
        return data
    
    def create(self, validated_data):
        """Create a new saved job with the current user"""
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)

class JobAlertSerializer(serializers.ModelSerializer):
    """Serializer for job alerts"""
    categories = JobCategorySerializer(many=True, read_only=True)
    
    class Meta:
        model = JobAlert
        fields = [
            'id', 'name', 'keywords', 'categories', 'experience_levels',
            'locations', 'salary_min', 'salary_max', 'is_active', 'frequency',
            'last_sent', 'created_at', 'updated_at'
        ]
        read_only_fields = ['user', 'last_sent', 'created_at', 'updated_at']

class JobAlertCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating job alerts"""
    class Meta:
        model = JobAlert
        fields = [
            'name', 'keywords', 'categories', 'experience_levels', 'locations',
            'salary_min', 'salary_max', 'is_active', 'frequency'
        ]
    
    def validate(self, data):
        """Validate job alert data"""
        if not data.get('keywords') and not data.get('categories') and not data.get('locations'):
            raise serializers.ValidationError("At least one search criteria must be specified")
        
        return data
    
    def create(self, validated_data):
        """Create a new job alert with the current user"""
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)

class JobSearchSerializer(serializers.Serializer):
    """Serializer for job search parameters"""
    keywords = serializers.CharField(required=False, allow_blank=True)
    category = serializers.IntegerField(required=False)
    experience_level = serializers.CharField(required=False)
    location = serializers.CharField(required=False, allow_blank=True)
    min_salary = serializers.DecimalField(required=False, max_digits=10, decimal_places=2)
    max_salary = serializers.DecimalField(required=False, max_digits=10, decimal_places=2)
    employment_type = serializers.CharField(required=False)
    is_remote = serializers.BooleanField(required=False)
    status = serializers.CharField(required=False, default='open')
    page = serializers.IntegerField(required=False, default=1)
    page_size = serializers.IntegerField(required=False, default=10)
