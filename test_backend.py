#!/usr/bin/env python3
"""
Simple test script to verify Django backend functionality
"""

import os
import sys
import django
from django.conf import settings

# Add the project directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Set up Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'jobfinder.settings')
django.setup()

def test_models():
    """Test that models can be imported and basic operations work"""
    try:
        from users.models import CustomUser
        from jobs.models import Job, JobCategory
        
        print("✓ Models imported successfully")
        
        # Test user creation
        user = CustomUser.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123',
            user_type='user'
        )
        print("✓ Test user created successfully")
        
        # Test company admin creation
        company_admin = CustomUser.objects.create_user(
            username='testcompany',
            email='company@example.com',
            password='companypass123',
            user_type='company_admin',
            company_name='Test Company Inc.'
        )
        print("✓ Test company admin created successfully")
        
        # Test job category creation
        category = JobCategory.objects.create(
            name='Software Development',
            description='Software development and programming jobs'
        )
        print("✓ Test job category created successfully")
        
        # Test job creation
        job = Job.objects.create(
            title='Test Software Engineer',
            company=company_admin,
            category=category,
            description='A test job posting',
            requirements='Python, Django, JavaScript',
            experience_level='mid',
            location='Remote',
            employment_type='full_time'
        )
        print("✓ Test job created successfully")
        
        # Clean up test data
        user.delete()
        company_admin.delete()
        category.delete()
        job.delete()
        print("✓ Test data cleaned up successfully")
        
        return True
        
    except Exception as e:
        print(f"✗ Error testing models: {e}")
        return False

def test_views():
    """Test that views can be imported"""
    try:
        from users.views import UserViewSet
        from jobs.views import JobViewSet
        
        print("✓ Views imported successfully")
        return True
        
    except Exception as e:
        print(f"✗ Error testing views: {e}")
        return False

def test_serializers():
    """Test that serializers can be imported"""
    try:
        from users.serializers import UserSerializer
        from jobs.serializers import JobSerializer
        
        print("✓ Serializers imported successfully")
        return True
        
    except Exception as e:
        print(f"✗ Error testing serializers: {e}")
        return False

def main():
    """Run all tests"""
    print("Testing Django Backend...")
    print("=" * 40)
    
    tests = [
        ("Models", test_models),
        ("Views", test_views),
        ("Serializers", test_serializers),
    ]
    
    passed = 0
    total = len(tests)
    
    for test_name, test_func in tests:
        print(f"\nTesting {test_name}...")
        if test_func():
            passed += 1
        print()
    
    print("=" * 40)
    print(f"Tests passed: {passed}/{total}")
    
    if passed == total:
        print("🎉 All tests passed! Django backend is working correctly.")
        return 0
    else:
        print("❌ Some tests failed. Please check the errors above.")
        return 1

if __name__ == '__main__':
    sys.exit(main())
