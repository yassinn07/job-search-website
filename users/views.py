from rest_framework import viewsets, status, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from django.contrib.auth import login, logout
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.core.mail import send_mail
from django.conf import settings

from .models import CustomUser, UserProfile, CompanyProfile
from .serializers import (
    UserSerializer, UserCreateSerializer, UserUpdateSerializer,
    LoginSerializer, PasswordChangeSerializer, PasswordResetSerializer,
    PasswordResetConfirmSerializer, UserProfileUpdateSerializer,
    CompanyProfileUpdateSerializer, UserSearchSerializer, UserDashboardSerializer
)

class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Custom permission to allow users to edit their own profile
    """
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj == request.user

class UserViewSet(viewsets.ModelViewSet):
    """
    ViewSet for user management
    """
    queryset = CustomUser.objects.select_related('profile', 'company_profile')
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrReadOnly]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['username', 'email', 'first_name', 'last_name', 'company_name']
    ordering_fields = ['username', 'date_joined', 'last_login']
    ordering = ['username']

    def get_permissions(self):
        """Allow unauthenticated access to register and login actions"""
        if self.action in ['register', 'login', 'signup']:
            return [permissions.AllowAny()]
        return super().get_permissions()

    def get_queryset(self):
        """Filter queryset based on user permissions"""
        if self.request.user.is_staff:
            return super().get_queryset()
        else:
            # Regular users can only see public profiles
            return super().get_queryset().filter(profile__profile_public=True)

    def get_serializer_class(self):
        """Return appropriate serializer class based on action"""
        if self.action == 'create':
            return UserCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return UserUpdateSerializer
        elif self.action == 'dashboard':
            return UserDashboardSerializer
        return UserSerializer

    @action(detail=False, methods=['post'])
    def register(self, request):
        """User registration endpoint"""
        print(f"Registration data received: {request.data}")
        serializer = UserCreateSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            token, created = Token.objects.get_or_create(user=user)
            
            return Response({
                'user': UserSerializer(user).data,
                'token': token.key,
                'message': 'User registered successfully'
            }, status=status.HTTP_201_CREATED)
        
        print(f"Serializer errors: {serializer.errors}")
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def signup(self, request):
        """User signup endpoint (alias for register)"""
        return self.register(request)

    @action(detail=False, methods=['post'])
    def login(self, request):
        """User login endpoint"""
        print(f"Login data received: {request.data}")
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            print(f"User authenticated: {user.username}")
            login(request, user)
            token, created = Token.objects.get_or_create(user=user)
            
            return Response({
                'user': UserSerializer(user).data,
                'token': token.key,
                'message': 'Login successful'
            })
        else:
            print(f"Login serializer errors: {serializer.errors}")
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def logout(self, request):
        """User logout endpoint"""
        if request.user.is_authenticated:
            # Delete the token
            try:
                request.user.auth_token.delete()
            except:
                pass
            logout(request)
            return Response({'message': 'Logout successful'})
        
        return Response({'message': 'User not authenticated'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def save_job(self, request):
        """Save a job for a user"""
        if not request.user.is_authenticated:
            return Response({'message': 'Authentication required'}, status=status.HTTP_401_UNAUTHORIZED)
        
        job_id = request.data.get('job_id')
        if not job_id:
            return Response({'message': 'Job ID is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            from jobs.models import Job
            job = Job.objects.get(id=job_id)
            
            # Add to user's saved jobs (you can implement this as a ManyToMany field)
            # For now, we'll just return success
            return Response({'message': 'Job saved successfully'}, status=status.HTTP_200_OK)
            
        except Job.DoesNotExist:
            return Response({'message': 'Job not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'message': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'])
    def saved_jobs(self, request):
        """Get user's saved jobs"""
        if not request.user.is_authenticated:
            return Response({'message': 'Authentication required'}, status=status.HTTP_401_UNAUTHORIZED)
        
        # For now, return empty list (you can implement this with a ManyToMany field)
        return Response([], status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'])
    def remove_saved_job(self, request):
        """Remove a job from user's saved jobs"""
        if not request.user.is_authenticated:
            return Response({'message': 'Authentication required'}, status=status.HTTP_401_UNAUTHORIZED)
        
        job_id = request.data.get('job_id')
        if not job_id:
            return Response({'message': 'Job ID is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            from jobs.models import Job
            job = Job.objects.get(id=job_id)
            
            # Remove from user's saved jobs (you can implement this as a ManyToMany field)
            # For now, we'll just return success
            return Response({'message': 'Job removed from saved jobs'}, status=status.HTTP_200_OK)
            
        except Job.DoesNotExist:
            return Response({'message': 'Job not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'message': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'])
    def me(self, request):
        """Get current user information"""
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    @action(detail=False, methods=['put', 'patch'])
    def update_profile(self, request):
        """Update current user profile"""
        serializer = UserUpdateSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def change_password(self, request):
        """Change user password"""
        serializer = PasswordChangeSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            user = request.user
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            
            # Delete old token and create new one
            try:
                user.auth_token.delete()
            except:
                pass
            token, created = Token.objects.get_or_create(user=user)
            
            return Response({
                'message': 'Password changed successfully',
                'token': token.key
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def reset_password(self, request):
        """Request password reset"""
        serializer = PasswordResetSerializer(data=request.data)
        if serializer.is_valid():
            email = serializer.validated_data['email']
            user = CustomUser.objects.get(email=email)
            
            # Generate reset token (in production, send email)
            # For demo purposes, we'll just return a success message
            return Response({
                'message': 'Password reset email sent (demo mode)',
                'email': email
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'])
    def reset_password_confirm(self, request):
        """Confirm password reset"""
        serializer = PasswordResetConfirmSerializer(data=request.data)
        if serializer.is_valid():
            # In production, validate the token
            # For demo purposes, we'll just return a success message
            return Response({
                'message': 'Password reset successful (demo mode)'
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'])
    def dashboard(self, request):
        """Get user dashboard data"""
        serializer = UserDashboardSerializer(request.user)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def search(self, request):
        """Search users based on criteria"""
        serializer = UserSearchSerializer(data=request.data)
        if serializer.is_valid():
            queryset = self.get_queryset()
            data = serializer.validated_data
            
            # Apply search filters
            if data.get('keywords'):
                keywords = data['keywords']
                queryset = queryset.filter(
                    Q(username__icontains=keywords) |
                    Q(first_name__icontains=keywords) |
                    Q(last_name__icontains=keywords) |
                    Q(bio__icontains=keywords) |
                    Q(company_name__icontains=keywords)
                )
            
            if data.get('user_type'):
                queryset = queryset.filter(user_type=data['user_type'])
            
            if data.get('location'):
                queryset = queryset.filter(location__icontains=data['location'])
            
            if data.get('skills'):
                skills = data['skills']
                queryset = queryset.filter(profile__skills__contains=skills)
            
            if data.get('experience_min') is not None:
                queryset = queryset.filter(profile__experience_years__gte=data['experience_min'])
            
            if data.get('experience_max') is not None:
                queryset = queryset.filter(profile__experience_years__lte=data['experience_max'])
            
            # Pagination
            page = data.get('page', 1)
            page_size = data.get('page_size', 10)
            start = (page - 1) * page_size
            end = start + page_size
            
            total_count = queryset.count()
            users = queryset[start:end]
            
            serializer = UserSerializer(users, many=True)
            return Response({
                'results': serializer.data,
                'total_count': total_count,
                'page': page,
                'page_size': page_size,
                'total_pages': (total_count + page_size - 1) // page_size
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['get'])
    def public_profile(self, request, pk=None):
        """Get public user profile"""
        user = get_object_or_404(CustomUser, pk=pk)
        
        # Check if profile is public
        if not user.profile.profile_public:
            return Response(
                {'error': 'Profile is private'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = UserSerializer(user)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def contact(self, request):
        """Handle contact form submissions"""
        try:
            data = request.data
            first_name = data.get('firstName', '')
            last_name = data.get('lastName', '')
            email = data.get('email', '')
            phone = data.get('phone', '')
            subject = data.get('subject', '')
            message = data.get('message', '')
            
            # Validate required fields
            if not all([first_name, last_name, email, subject, message]):
                return Response({
                    'message': 'Please fill in all required fields'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Prepare email content
            email_subject = f"Contact Form: {subject}"
            email_body = f"""
New contact form submission from JobFinder website:

Name: {first_name} {last_name}
Email: {email}
Phone: {phone}
Subject: {subject}

Message:
{message}

---
This message was sent from the JobFinder contact form.
            """
            
            # Send email to your private email
            try:
                send_mail(
                    subject=email_subject,
                    message=email_body,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=['yasfar2004@gmail.com'],
                    fail_silently=False,
                )
                
                return Response({
                    'message': 'Message sent successfully! We\'ll get back to you soon.'
                }, status=status.HTTP_200_OK)
                
            except Exception as e:
                print(f"Email sending failed: {e}")
                return Response({
                    'message': 'Message received but there was an issue sending the email. Please try again later.'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                
        except Exception as e:
            print(f"Contact form error: {e}")
            return Response({
                'message': 'An error occurred while processing your message. Please try again.'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class UserProfileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for user profile management
    """
    queryset = UserProfile.objects.select_related('user')
    serializer_class = UserProfileUpdateSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Users can only see their own profile"""
        return super().get_queryset().filter(user=self.request.user)

    def perform_create(self, serializer):
        """Set user to current user when creating profile"""
        serializer.save(user=self.request.user)

    @action(detail=False, methods=['post'])
    def add_skill(self, request):
        """Add a skill to user profile"""
        skill = request.data.get('skill')
        if not skill:
            return Response(
                {'error': 'Skill is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        profile, created = UserProfile.objects.get_or_create(user=request.user)
        profile.add_skill(skill)
        
        serializer = UserProfileUpdateSerializer(profile)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def remove_skill(self, request):
        """Remove a skill from user profile"""
        skill = request.data.get('skill')
        if not skill:
            return Response(
                {'error': 'Skill is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            profile = request.user.profile
            profile.remove_skill(skill)
            
            serializer = UserProfileUpdateSerializer(profile)
            return Response(serializer.data)
        except UserProfile.DoesNotExist:
            return Response(
                {'error': 'Profile not found'},
                status=status.HTTP_404_NOT_FOUND
            )

class CompanyProfileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for company profile management
    """
    queryset = CompanyProfile.objects.select_related('user')
    serializer_class = CompanyProfileUpdateSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Company admins can only see their own company profile"""
        return super().get_queryset().filter(user=self.request.user)

    def perform_create(self, serializer):
        """Set user to current user when creating company profile"""
        serializer.save(user=self.request.user)

    @action(detail=False, methods=['get'])
    def company_stats(self, request):
        """Get company statistics"""
        if not request.user.is_company_admin:
            return Response(
                {'error': 'Only company administrators can view company statistics'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get company statistics
        from jobs.models import Job, JobApplication
        
        total_jobs = Job.objects.filter(company=request.user).count()
        open_jobs = Job.objects.filter(company=request.user, status='open').count()
        total_applications = JobApplication.objects.filter(
            job__company=request.user
        ).count()
        
        return Response({
            'total_jobs': total_jobs,
            'open_jobs': open_jobs,
            'total_applications': total_applications
        })
