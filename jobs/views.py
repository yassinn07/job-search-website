from rest_framework import viewsets, status, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q, Count
from django.utils import timezone
from django.shortcuts import get_object_or_404

from .models import Job, JobCategory, JobRequirement, JobApplication, SavedJob, JobAlert
from .serializers import (
    JobSerializer, JobCreateSerializer, JobUpdateSerializer,
    JobCategorySerializer, JobRequirementSerializer,
    JobApplicationSerializer, JobApplicationCreateSerializer, JobApplicationUpdateSerializer,
    SavedJobSerializer, SavedJobCreateSerializer,
    JobAlertSerializer, JobAlertCreateSerializer, JobSearchSerializer
)

class IsCompanyAdminOrReadOnly(permissions.BasePermission):
    """
    Custom permission to allow company admins to edit jobs
    """
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return request.user.is_authenticated and request.user.is_company_admin

class IsJobOwnerOrReadOnly(permissions.BasePermission):
    """
    Custom permission to allow job owners to edit their jobs
    """
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.company == request.user

class JobCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for job categories (read-only)
    """
    queryset = JobCategory.objects.filter(is_active=True)
    serializer_class = JobCategorySerializer
    permission_classes = [permissions.AllowAny]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'job_count', 'created_at']
    ordering = ['name']

class JobViewSet(viewsets.ModelViewSet):
    """
    ViewSet for job postings
    """
    queryset = Job.objects.select_related('company', 'category').prefetch_related('detailed_requirements')
    serializer_class = JobSerializer
    permission_classes = [IsCompanyAdminOrReadOnly, IsJobOwnerOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'experience_level', 'employment_type', 'is_remote', 'category']
    search_fields = ['title', 'description', 'requirements', 'company__company_name', 'location']
    ordering_fields = ['posted_date', 'updated_date', 'salary_min', 'salary_max', 'views_count']
    ordering = ['-posted_date']

    def get_queryset(self):
        """Filter queryset based on user and request parameters"""
        queryset = super().get_queryset()
        
        # Only apply default status=open for list-like actions.
        # For detail/updates, we must allow closed jobs to be fetched (to re-activate them).
        action = getattr(self, 'action', None)
        if action in ['list', 'featured', 'urgent', 'recent', 'search', 'statistics'] or action is None:
            status_filter = self.request.query_params.get('status', 'open')
            if status_filter != '':
                queryset = queryset.filter(status=status_filter)
        else:
            # For retrieve/update/partial_update/destroy, honor explicit status filter only
            status_filter = self.request.query_params.get('status', None)
            if status_filter:
                queryset = queryset.filter(status=status_filter)
        
        # Filter by company if user is company admin
        if self.request.user.is_authenticated and self.request.user.is_company_admin:
            company_filter = self.request.query_params.get('company', None)
            if company_filter:
                queryset = queryset.filter(company__id=company_filter)
        
        # Filter by location
        location = self.request.query_params.get('location', None)
        if location:
            queryset = queryset.filter(location__icontains=location)
        
        # Filter by salary range
        min_salary = self.request.query_params.get('min_salary', None)
        max_salary = self.request.query_params.get('max_salary', None)
        if min_salary:
            queryset = queryset.filter(max_salary__gte=min_salary)
        if max_salary:
            queryset = queryset.filter(min_salary__lte=max_salary)
        
        # Filter by remote work
        is_remote = self.request.query_params.get('is_remote', None)
        if is_remote is not None:
            queryset = queryset.filter(is_remote=is_remote.lower() == 'true')
        
        return queryset

    def get_serializer_class(self):
        """Return appropriate serializer class based on action"""
        if self.action == 'create':
            return JobCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return JobUpdateSerializer
        return JobSerializer

    def perform_create(self, serializer):
        """Set company to current user when creating job"""
        serializer.save(company=self.request.user)

    @action(detail=True, methods=['post'])
    def increment_views(self, request, pk=None):
        """Increment job view count"""
        job = self.get_object()
        job.increment_views()
        return Response({'status': 'View count incremented'})

    @action(detail=False, methods=['get'])
    def featured(self, request):
        """Get featured jobs"""
        featured_jobs = self.get_queryset().filter(is_featured=True, status='open')[:10]
        serializer = self.get_serializer(featured_jobs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def urgent(self, request):
        """Get urgent jobs"""
        urgent_jobs = self.get_queryset().filter(is_urgent=True, status='open')[:10]
        serializer = self.get_serializer(urgent_jobs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def recent(self, request):
        """Get recently posted jobs"""
        recent_jobs = self.get_queryset().filter(status='open')[:20]
        serializer = self.get_serializer(recent_jobs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def search(self, request):
        """Advanced job search"""
        serializer = JobSearchSerializer(data=request.data)
        if serializer.is_valid():
            queryset = self.get_queryset()
            
            # Apply search filters
            data = serializer.validated_data
            
            if data.get('keywords'):
                keywords = data['keywords']
                queryset = queryset.filter(
                    Q(title__icontains=keywords) |
                    Q(description__icontains=keywords) |
                    Q(requirements__icontains=keywords) |
                    Q(company__company_name__icontains=keywords)
                )
            
            if data.get('category'):
                queryset = queryset.filter(category_id=data['category'])
            
            if data.get('experience_level'):
                queryset = queryset.filter(experience_level=data['experience_level'])
            
            if data.get('location'):
                queryset = queryset.filter(location__icontains=data['location'])
            
            if data.get('min_salary'):
                queryset = queryset.filter(max_salary__gte=data['min_salary'])
            
            if data.get('max_salary'):
                queryset = queryset.filter(min_salary__lte=data['max_salary'])
            
            if data.get('employment_type'):
                queryset = queryset.filter(employment_type=data['employment_type'])
            
            if data.get('is_remote') is not None:
                queryset = queryset.filter(is_remote=data['is_remote'])
            
            # Pagination
            page = data.get('page', 1)
            page_size = data.get('page_size', 10)
            start = (page - 1) * page_size
            end = start + page_size
            
            total_count = queryset.count()
            jobs = queryset[start:end]
            
            serializer = self.get_serializer(jobs, many=True)
            return Response({
                'results': serializer.data,
                'total_count': total_count,
                'page': page,
                'page_size': page_size,
                'total_pages': (total_count + page_size - 1) // page_size
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'])
    def statistics(self, request):
        """Get job statistics"""
        total_jobs = Job.objects.count()
        open_jobs = Job.objects.filter(status='open').count()
        closed_jobs = Job.objects.filter(status='closed').count()
        
        # Jobs by experience level
        experience_stats = Job.objects.filter(status='open').values('experience_level').annotate(
            count=Count('id')
        ).order_by('experience_level')
        
        # Jobs by category
        category_stats = Job.objects.filter(status='open').values('category__name').annotate(
            count=Count('id')
        ).order_by('-count')[:10]
        
        return Response({
            'total_jobs': total_jobs,
            'open_jobs': open_jobs,
            'closed_jobs': closed_jobs,
            'experience_levels': experience_stats,
            'top_categories': category_stats
        })

class JobRequirementViewSet(viewsets.ModelViewSet):
    """
    ViewSet for job requirements
    """
    queryset = JobRequirement.objects.all()
    serializer_class = JobRequirementSerializer
    permission_classes = [permissions.IsAuthenticated, IsJobOwnerOrReadOnly]

    def get_queryset(self):
        """Filter requirements by job"""
        queryset = super().get_queryset()
        job_id = self.request.query_params.get('job', None)
        if job_id:
            queryset = queryset.filter(job_id=job_id)
        return queryset

class JobApplicationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for job applications
    """
    queryset = JobApplication.objects.select_related('job', 'applicant')
    serializer_class = JobApplicationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Filter applications based on user role"""
        queryset = super().get_queryset()
        
        if self.request.user.is_company_admin:
            # Company admins can see applications for their jobs
            return queryset.filter(job__company=self.request.user)
        else:
            # Regular users can only see their own applications
            return queryset.filter(applicant=self.request.user)

    def get_serializer_class(self):
        """Return appropriate serializer class based on action"""
        if self.action == 'create':
            return JobApplicationCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return JobApplicationUpdateSerializer
        return JobApplicationSerializer

    def perform_create(self, serializer):
        """Set applicant to current user when creating application"""
        serializer.save(applicant=self.request.user)

    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        """Update application status (employer use)"""
        if not request.user.is_company_admin:
            return Response(
                {'error': 'Only company administrators can update application status'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        application = self.get_object()
        new_status = request.data.get('status')
        notes = request.data.get('notes', '')
        
        if not new_status:
            return Response(
                {'error': 'Status is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        application.update_status(new_status, notes)
        serializer = self.get_serializer(application)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def by_job(self, request):
        """Get applications for a specific job"""
        job_id = request.query_params.get('job_id')
        if not job_id:
            return Response(
                {'error': 'job_id parameter is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if not request.user.is_company_admin:
            return Response(
                {'error': 'Only company administrators can view job applications'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        applications = self.get_queryset().filter(job_id=job_id)
        serializer = self.get_serializer(applications, many=True)
        return Response(serializer.data)

class SavedJobViewSet(viewsets.ModelViewSet):
    """
    ViewSet for saved jobs
    """
    queryset = SavedJob.objects.select_related('job', 'user')
    serializer_class = SavedJobSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Users can only see their own saved jobs"""
        return super().get_queryset().filter(user=self.request.user)

    def get_serializer_class(self):
        """Return appropriate serializer class based on action"""
        if self.action == 'create':
            return SavedJobCreateSerializer
        return SavedJobSerializer

    def perform_create(self, serializer):
        """Set user to current user when creating saved job"""
        serializer.save(user=self.request.user)

    @action(detail=False, methods=['post'])
    def toggle_save(self, request):
        """Toggle job save status"""
        job_id = request.data.get('job_id')
        if not job_id:
            return Response(
                {'error': 'job_id is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        job = get_object_or_404(Job, id=job_id)
        saved_job = SavedJob.objects.filter(user=request.user, job=job).first()
        
        if saved_job:
            # Unsave the job
            saved_job.delete()
            return Response({'status': 'unsaved', 'message': 'Job removed from saved list'})
        else:
            # Save the job (handle race condition gracefully)
            try:
                SavedJob.objects.create(user=request.user, job=job)
                return Response({'status': 'saved', 'message': 'Job added to saved list'})
            except Exception:
                # If a concurrent request created it, treat as already saved
                return Response({'status': 'saved', 'message': 'Job already saved'})

class JobAlertViewSet(viewsets.ModelViewSet):
    """
    ViewSet for job alerts
    """
    queryset = JobAlert.objects.select_related('user').prefetch_related('categories')
    serializer_class = JobAlertSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Users can only see their own job alerts"""
        return super().get_queryset().filter(user=self.request.user)

    def get_serializer_class(self):
        """Return appropriate serializer class based on action"""
        if self.action == 'create':
            return JobAlertCreateSerializer
        return JobAlertSerializer

    def perform_create(self, serializer):
        """Set user to current user when creating job alert"""
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'])
    def test_alert(self, request, pk=None):
        """Test job alert by showing matching jobs"""
        alert = self.get_object()
        matching_jobs = alert.get_matching_jobs()
        
        # Limit to 10 jobs for testing
        test_jobs = matching_jobs[:10]
        serializer = JobSerializer(test_jobs, many=True)
        
        return Response({
            'alert': JobAlertSerializer(alert).data,
            'matching_jobs': serializer.data,
            'total_matches': matching_jobs.count()
        })
