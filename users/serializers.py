from rest_framework import serializers
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from .models import CustomUser, UserProfile, CompanyProfile

class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer for user profiles"""
    class Meta:
        model = UserProfile
        fields = [
            'skills', 'experience_years', 'education', 'certifications',
            'linkedin_url', 'github_url', 'portfolio_url', 'job_alerts',
            'newsletter_subscription', 'profile_public', 'show_contact_info'
        ]

class CompanyProfileSerializer(serializers.ModelSerializer):
    """Serializer for company profiles"""
    class Meta:
        model = CompanyProfile
        fields = [
            'industry', 'company_size', 'founded_year', 'website',
            'address_line1', 'address_line2', 'city', 'state', 'postal_code', 'country',
            'logo', 'banner_image', 'company_culture', 'benefits'
        ]

class UserSerializer(serializers.ModelSerializer):
    """Serializer for user information"""
    profile = UserProfileSerializer(required=False)
    company_profile = CompanyProfileSerializer(required=False)
    
    class Meta:
        model = CustomUser
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'phone_number',
            'location', 'bio', 'user_type', 'company_name', 'company_description',
            'profile_picture', 'resume', 'created_at', 'updated_at',
            'profile', 'company_profile'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

class UserCreateSerializer(serializers.ModelSerializer):
    """Serializer for user registration"""
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)
    
    class Meta:
        model = CustomUser
        fields = [
            'username', 'email', 'password', 'confirm_password', 'user_type', 'company_name'
        ]
    
    def validate(self, attrs):
        """Validate user registration data"""
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError("Passwords don't match")
        
        # Convert empty string to None for company_name if not company admin
        if attrs.get('user_type') != 'company_admin':
            attrs['company_name'] = None
        
        # Validate company name for company admins
        if attrs.get('user_type') == 'company_admin' and not attrs.get('company_name'):
            raise serializers.ValidationError("Company name is required for company administrators")
        
        return attrs
    
    def create(self, validated_data):
        """Create user and associated profiles"""
        # Remove confirm_password from validated data
        validated_data.pop('confirm_password')
        
        # Create user
        user = CustomUser.objects.create_user(**validated_data)
        
        # Create basic user profile
        UserProfile.objects.get_or_create(user=user, defaults={})
        
        # Create company profile if user is company admin
        if user.user_type == 'company_admin':
            CompanyProfile.objects.get_or_create(user=user, defaults={})
        
        return user

class UserUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating user information"""
    profile = UserProfileSerializer(required=False)
    company_profile = CompanyProfileSerializer(required=False)
    
    class Meta:
        model = CustomUser
        fields = [
            'first_name', 'last_name', 'phone_number', 'location', 'bio',
            'company_description', 'profile_picture', 'resume', 'profile', 'company_profile'
        ]
    
    def update(self, instance, validated_data):
        """Update user and associated profiles"""
        # Extract profile data
        profile_data = validated_data.pop('profile', {})
        company_profile_data = validated_data.pop('company_profile', {})
        
        # Update user
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Update user profile
        if profile_data:
            profile, created = UserProfile.objects.get_or_create(user=instance)
            for attr, value in profile_data.items():
                setattr(profile, attr, value)
            profile.save()
        
        # Update company profile
        if company_profile_data and instance.user_type == 'company_admin':
            company_profile, created = CompanyProfile.objects.get_or_create(user=instance)
            for attr, value in company_profile_data.items():
                setattr(company_profile, attr, value)
            company_profile.save()
        
        return instance

class LoginSerializer(serializers.Serializer):
    """Serializer for user login"""
    username = serializers.CharField()
    password = serializers.CharField()
    
    def validate(self, attrs):
        """Validate login credentials"""
        username = attrs.get('username')
        password = attrs.get('password')
        
        print(f"LoginSerializer validate - username: {username}, password length: {len(password) if password else 0}")
        
        if username and password:
            try:
                # Try to get the user first
                user = CustomUser.objects.get(username=username)
                print(f"User found: {user.username}, checking password...")
                
                # Check if password is correct
                if user.check_password(password):
                    print(f"Password is correct for user: {user.username}")
                    if not user.is_active:
                        raise serializers.ValidationError('User account is disabled')
                    attrs['user'] = user
                else:
                    print(f"Password is incorrect for user: {user.username}")
                    raise serializers.ValidationError('Invalid credentials')
            except CustomUser.DoesNotExist:
                print(f"User not found: {username}")
                raise serializers.ValidationError('Invalid credentials')
        else:
            raise serializers.ValidationError('Must include username and password')
        
        return attrs

class PasswordChangeSerializer(serializers.Serializer):
    """Serializer for password change"""
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, validators=[validate_password])
    confirm_password = serializers.CharField(required=True)
    
    def validate(self, attrs):
        """Validate password change data"""
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError("New passwords don't match")
        return attrs
    
    def validate_old_password(self, value):
        """Validate old password"""
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Old password is incorrect')
        return value

class PasswordResetSerializer(serializers.Serializer):
    """Serializer for password reset request"""
    email = serializers.EmailField()
    
    def validate_email(self, value):
        """Validate email exists"""
        if not CustomUser.objects.filter(email=value).exists():
            raise serializers.ValidationError('No user found with this email address')
        return value

class PasswordResetConfirmSerializer(serializers.Serializer):
    """Serializer for password reset confirmation"""
    token = serializers.CharField()
    new_password = serializers.CharField(validators=[validate_password])
    confirm_password = serializers.CharField()
    
    def validate(self, attrs):
        """Validate password reset confirmation data"""
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError("Passwords don't match")
        return attrs

class UserProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating user profile"""
    class Meta:
        model = UserProfile
        fields = [
            'skills', 'experience_years', 'education', 'certifications',
            'linkedin_url', 'github_url', 'portfolio_url', 'job_alerts',
            'newsletter_subscription', 'profile_public', 'show_contact_info'
        ]
    
    def update(self, instance, validated_data):
        """Update user profile"""
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance

class CompanyProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating company profile"""
    class Meta:
        model = CompanyProfile
        fields = [
            'industry', 'company_size', 'founded_year', 'website',
            'address_line1', 'address_line2', 'city', 'state', 'postal_code', 'country',
            'logo', 'banner_image', 'company_culture', 'benefits'
        ]
    
    def update(self, instance, validated_data):
        """Update company profile"""
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance

class UserSearchSerializer(serializers.Serializer):
    """Serializer for user search parameters"""
    keywords = serializers.CharField(required=False, allow_blank=True)
    user_type = serializers.CharField(required=False)
    location = serializers.CharField(required=False, allow_blank=True)
    skills = serializers.ListField(child=serializers.CharField(), required=False)
    experience_min = serializers.IntegerField(required=False, min_value=0)
    experience_max = serializers.IntegerField(required=False, min_value=0)
    page = serializers.IntegerField(required=False, default=1)
    page_size = serializers.IntegerField(required=False, default=10)

class UserDashboardSerializer(serializers.ModelSerializer):
    """Serializer for user dashboard data"""
    profile = UserProfileSerializer(read_only=True)
    company_profile = CompanyProfileSerializer(read_only=True)
    
    class Meta:
        model = CustomUser
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'phone_number',
            'location', 'bio', 'user_type', 'company_name', 'company_description',
            'profile_picture', 'resume', 'profile', 'company_profile'
        ]
