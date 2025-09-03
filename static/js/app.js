// JobFinder - Main JavaScript Application
// Phase 3: Django Backend Integration with AJAX

class JobFinder {
    constructor() {
        this.currentUser = null;
        this.isCompanyAdmin = false;
        this.jobs = [];
        this.applications = [];
        this.savedJobs = [];
        this.savedJobIds = new Set();
        this.currentPage = 1;
        this.jobsPerPage = 10;
        this.apiBaseUrl = '/api';
        this.csrfToken = this.getCSRFToken();
        this.isLoadingCompanyDashboard = false;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.checkAuthentication();
        this.setupMobileMenu();
        this.loadInitialData();
    }

    getCSRFToken() {
        const token = document.querySelector('[name=csrfmiddlewaretoken]');
        if (token && token.value) return token.value;
        // Fallback: try to read csrftoken from cookies
        const match = document.cookie.match(/csrftoken=([^;]+)/);
        return match ? decodeURIComponent(match[1]) : '';
    }

    setupEventListeners() {
        // Mobile menu toggle
        const hamburger = document.querySelector('.hamburger');
        if (hamburger) {
            hamburger.addEventListener('click', () => this.toggleMobileMenu());
        }

        // Signup form
        const signupForm = document.getElementById('signupForm');
        if (signupForm) {
            signupForm.addEventListener('submit', (e) => this.handleSignup(e));
            this.setupRealTimeValidation(signupForm);
        }

        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
            this.setupRealTimeValidation(loginForm);
        }

        // Company admin checkbox
        const isCompanyAdminCheckbox = document.getElementById('isCompanyAdmin');
        if (isCompanyAdminCheckbox) {
            isCompanyAdminCheckbox.addEventListener('change', (e) => this.toggleCompanyField(e));
        }

        // Job search
        const searchBtn = document.getElementById('searchBtn');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => this.searchJobs());
        }

        // Home page search
        const homeSearchBtn = document.querySelector('.search-btn');
        if (homeSearchBtn) {
            homeSearchBtn.addEventListener('click', () => this.searchJobsFromHome());
        }

        // Add job button
        const addJobBtn = document.getElementById('addJobBtn');
        if (addJobBtn) {
            addJobBtn.addEventListener('click', () => this.openJobModal());
        }

        // Job form
        const jobForm = document.getElementById('jobForm');
        if (jobForm) {
            jobForm.addEventListener('submit', (e) => this.handleJobSubmit(e));
        }

        // Add Job cancel button
        const cancelJobBtn = document.getElementById('cancelJobBtn');
        if (cancelJobBtn) {
            cancelJobBtn.addEventListener('click', () => {
                const jobFormEl = document.getElementById('jobForm');
                if (jobFormEl) jobFormEl.reset();
                const modal = document.getElementById('jobModal');
                this.closeModal(modal);
            });
        }

        // Apply button
        const applyBtn = document.getElementById('applyBtn');
        if (applyBtn) {
            applyBtn.addEventListener('click', () => this.openApplicationModal());
        }

        // Application form
        const applicationForm = document.getElementById('applicationForm');
        if (applicationForm) {
            applicationForm.addEventListener('submit', (e) => this.handleApplicationSubmit(e));
        }

        // Contact form
        const contactForm = document.getElementById('contactForm');
        if (contactForm) {
            contactForm.addEventListener('submit', (e) => this.handleContactSubmit(e));
        }

        // Profile form
        const profileForm = document.getElementById('profileForm');
        if (profileForm) {
            profileForm.addEventListener('submit', (e) => this.handleProfileUpdate(e));
        }

        // Setup navigation event listeners
        this.setupNavigationEventListeners();

        // Logout
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => this.handleLogout(e));
        }

        // Tab switching
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e));
        });

        // Modal close buttons
        const closeBtns = document.querySelectorAll('.close');
        closeBtns.forEach(btn => {
            btn.addEventListener('click', () => this.closeModal(btn.closest('.modal')));
        });

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal(e.target);
            }
        });
    }

    setupMobileMenu() {
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu) {
            navMenu.classList.remove('active');
        }
    }

    toggleMobileMenu() {
        const navMenu = document.querySelector('.nav-menu');
        const hamburger = document.querySelector('.hamburger');
        
        if (navMenu) {
            navMenu.classList.toggle('active');
            hamburger.classList.toggle('active');
        }
    }

    async loadInitialData() {
        try {
            await this.loadJobs();
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }

    async loadJobs() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/jobs/`);
            if (response.ok) {
                const data = await response.json();
                this.jobs = data.results || data;
                this.displayJobs(this.jobs);
                this.updateJobsCount(this.jobs.length);
            } else {
                console.error('Failed to load jobs');
            }
        } catch (error) {
            console.error('Error loading jobs:', error);
        }
    }

    checkAuthentication() {
        const currentUser = localStorage.getItem('currentUser');
        if (currentUser) {
            try {
            this.currentUser = JSON.parse(currentUser);
                console.log('checkAuthentication - loaded from localStorage:', this.currentUser);
                
                // Check if the user data looks valid
                if (!this.currentUser || typeof this.currentUser !== 'object') {
                    console.error('Invalid user data in localStorage, clearing...');
                    localStorage.removeItem('currentUser');
                    this.currentUser = null;
                    return;
                }
                
                this.isCompanyAdmin = this.currentUser.user_type === 'company_admin';
            this.updateNavigation();
            this.loadUserData();
            } catch (error) {
                console.error('Error parsing user data from localStorage:', error);
                localStorage.removeItem('currentUser');
                this.currentUser = null;
            }
        }
    }

    updateNavigation() {
        const navMenu = document.getElementById('navMenu');
        if (!navMenu) return;

        const authLinks = navMenu.querySelector('.auth-links');
        const userLinks = navMenu.querySelector('.user-links');
        const dashboardLink = document.getElementById('dashboardLink');

        if (this.currentUser) {
            if (authLinks) authLinks.style.display = 'none';
            if (userLinks) userLinks.style.display = 'block';
            
            if (dashboardLink) {
            if (this.isCompanyAdmin) {
                    dashboardLink.href = '/company-dashboard/';
                    dashboardLink.textContent = 'Company Dashboard';
            } else {
                    dashboardLink.href = '/user-dashboard/';
                    dashboardLink.textContent = 'User Dashboard';
                }
            }
        } else {
            if (authLinks) authLinks.style.display = 'block';
            if (userLinks) userLinks.style.display = 'none';
        }
    }

    setupNavigationEventListeners() {
        // Setup logout button event listener
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => this.handleLogout(e));
        }

        // Setup dashboard link event listener
        const dashboardLink = document.getElementById('dashboardLink');
        if (dashboardLink) {
            dashboardLink.addEventListener('click', (e) => {
                e.preventDefault();
                if (this.currentUser) {
                    if (this.isCompanyAdmin) {
                        window.location.href = '/company-dashboard/';
                    } else {
                        window.location.href = '/user-dashboard/';
                    }
                }
            });
        }
    }

    loadUserData() {
        if (this.currentUser) {
            this.loadMe();
            
            // Only load applications and saved jobs for regular users
            if (!this.isCompanyAdmin) {
            this.loadApplications();
            this.loadSavedJobs();
            }
            
            this.updateDashboardStats();
        }
    }

    // Form Validation Methods
    validateSignupForm(formData) {
        const errors = {};

        if (!formData.username || formData.username.length < 3) {
            errors.username = 'Username must be at least 3 characters long';
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!formData.email || !emailRegex.test(formData.email)) {
            errors.email = 'Please enter a valid email address';
        }

        if (!formData.password || formData.password.length < 8) {
            errors.password = 'Password must be at least 8 characters long';
        }

        if (formData.password !== formData.confirmPassword) {
            errors.confirmPassword = 'Passwords do not match';
        }

        if (formData.isCompanyAdmin && !formData.companyName) {
            errors.companyName = 'Company name is required for company administrators';
        }

        return errors;
    }

    validateLoginForm(formData) {
        const errors = {};

        if (!formData.username) {
            errors.username = 'Username or email is required';
        }

        if (!formData.password) {
            errors.password = 'Password is required';
        }

        return errors;
    }

    validateJobForm(formData) {
        const errors = {};

        if (!formData.title) {
            errors.title = 'Job title is required';
        }

        if (!formData.min_salary || !formData.max_salary) {
            errors.salary = 'Salary range is required';
        }

        if (!formData.experience_level) {
            errors.experience = 'Experience level is required';
        }

        if (!formData.description) {
            errors.description = 'Job description is required';
        }

        return errors;
    }

    // Event Handlers
    async handleSignup(e) {
        e.preventDefault();
        
        const formData = {
            username: document.getElementById('username').value,
            email: document.getElementById('email').value,
            password: document.getElementById('password').value,
            confirmPassword: document.getElementById('confirmPassword').value,
            isCompanyAdmin: document.getElementById('isCompanyAdmin').checked,
            companyName: document.getElementById('companyName').value
        };

        const errors = this.validateSignupForm(formData);
        
        if (Object.keys(errors).length > 0) {
            this.displayFormErrors(errors);
            return;
        }

        this.clearFormErrors();

        try {
            const signupData = {
            username: formData.username,
            email: formData.email,
            password: formData.password,
                confirm_password: formData.confirmPassword,
                user_type: formData.isCompanyAdmin ? 'company_admin' : 'user',
                company_name: formData.isCompanyAdmin ? formData.companyName : null
            };

            const response = await fetch(`${this.apiBaseUrl}/users/signup/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.csrfToken
                },
                body: JSON.stringify(signupData)
            });

            if (response.ok) {
        this.showSuccess('Account created successfully! Please login.');
        setTimeout(() => {
                    window.location.href = '/login/';
        }, 2000);
            } else {
                const errorData = await response.json();
                console.log('Signup error details:', errorData);
                
                // Display specific validation errors
                if (errorData && typeof errorData === 'object') {
                    let errorMessage = 'Signup failed: ';
                    Object.keys(errorData).forEach(field => {
                        if (Array.isArray(errorData[field])) {
                            errorMessage += `${field}: ${errorData[field][0]}. `;
                        }
                    });
                    this.showError(errorMessage);
                } else {
                    this.showError(errorData.message || 'Signup failed');
                }
            }
        } catch (error) {
            console.error('Signup error:', error);
            this.showError('An error occurred during signup');
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const formData = {
            username: document.getElementById('username').value,
            password: document.getElementById('password').value
        };

        const errors = this.validateLoginForm(formData);
        
        if (Object.keys(errors).length > 0) {
            this.displayFormErrors(errors);
            return;
        }

        this.clearFormErrors();

        try {
            const response = await fetch(`${this.apiBaseUrl}/users/login/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.csrfToken
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                const userData = await response.json();
                this.currentUser = userData.user;
                this.isCompanyAdmin = userData.user.user_type === 'company_admin';
                
                localStorage.setItem('currentUser', JSON.stringify(userData.user));
                localStorage.setItem('token', userData.token);

            this.showSuccess('Login successful!');
            
            setTimeout(() => {
                if (this.isCompanyAdmin) {
                        window.location.href = '/company-dashboard/';
                } else {
                        window.location.href = '/user-dashboard/';
                }
            }, 1500);
        } else {
                const errorData = await response.json();
                console.log('Login error details:', errorData);
                
                // Display specific validation errors
                if (errorData && typeof errorData === 'object') {
                    let errorMessage = 'Login failed: ';
                    Object.keys(errorData).forEach(field => {
                        if (Array.isArray(errorData[field])) {
                            errorMessage += `${errorData[field][0]}. `;
                        }
                    });
                    this.showError(errorMessage);
                } else {
                    this.showError(errorData.message || 'Invalid credentials');
                }
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showError('An error occurred during login');
        }
    }

    async handleJobSubmit(e) {
        e.preventDefault();
        
        const formData = {
            title: document.getElementById('jobTitle').value,
            min_salary: document.getElementById('jobMinSalary').value,
            max_salary: document.getElementById('jobMaxSalary').value,
            experience_level: document.getElementById('jobExperience').value,
            status: document.getElementById('jobStatus').value,
            location: document.getElementById('jobLocation').value,
            description: document.getElementById('jobDescription').value,
            requirements: document.getElementById('jobRequirements').value,
            responsibilities: document.getElementById('jobResponsibilities').value,
            benefits: document.getElementById('jobBenefits').value,
            employment_type: document.getElementById('jobEmploymentType').value,
            is_remote: document.getElementById('jobIsRemote').checked
        };

        const errors = this.validateJobForm(formData);
        
        if (Object.keys(errors).length > 0) {
            this.showError('Please fill in all required fields');
            return;
        }

        try {
            const jobId = document.getElementById('jobId')?.value;
            const isEdit = Boolean(jobId);
            const endpoint = isEdit ? `${this.apiBaseUrl}/jobs/${jobId}/` : `${this.apiBaseUrl}/jobs/`;
            const method = isEdit ? 'PATCH' : 'POST';

            const response = await fetch(endpoint, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.csrfToken,
                    'Authorization': `Token ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                this.showSuccess(isEdit ? 'Job updated successfully!' : 'Job posted successfully!');
        this.closeModal(document.getElementById('jobModal'));
                await this.loadJobs();
        this.loadCompanyDashboard();
            } else {
                const errorData = await response.json();
                this.showError(errorData.message || (isEdit ? 'Failed to update job' : 'Failed to post job'));
            }
        } catch (error) {
            console.error('Job submission error:', error);
            this.showError('An error occurred while saving the job');
        }
    }

    async handleApplicationSubmit(e) {
        e.preventDefault();
        
        const formData = {
            cover_letter: document.getElementById('coverLetter').value,
            resume: document.getElementById('resume').files[0]
        };

        try {
            const formDataObj = new FormData();
            formDataObj.append('cover_letter', formData.cover_letter);
            if (formData.resume) {
                formDataObj.append('resume', formData.resume);
            }

            const response = await fetch(`${this.apiBaseUrl}/applications/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Token ${localStorage.getItem('token')}`
                },
                body: formDataObj
            });

            if (response.ok) {
        this.showSuccess('Application submitted successfully!');
        this.closeModal(document.getElementById('applicationModal'));
            } else {
                const errorData = await response.json();
                this.showError(errorData.message || 'Failed to submit application');
            }
        } catch (error) {
            console.error('Application submission error:', error);
            this.showError('An error occurred while submitting the application');
        }
    }

    async handleContactSubmit(e) {
        e.preventDefault();
        
        const formData = {
            firstName: document.getElementById('firstName').value,
            lastName: document.getElementById('lastName').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            subject: document.getElementById('subject').value,
            message: document.getElementById('message').value
        };

        // Validate required fields
        if (!formData.firstName || !formData.lastName || !formData.email || !formData.subject || !formData.message) {
            this.showError('Please fill in all required fields');
            return;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/users/contact/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.csrfToken
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                const result = await response.json();
                this.showSuccess(result.message || 'Message sent successfully! We\'ll get back to you soon.');
        e.target.reset();
            } else {
                const errorData = await response.json();
                this.showError(errorData.message || 'Failed to send message. Please try again.');
            }
        } catch (error) {
            console.error('Contact form error:', error);
            this.showError('An error occurred while sending your message. Please try again.');
        }
    }

    async handleProfileUpdate(e) {
        e.preventDefault();
        
        // Create FormData to handle file uploads
        const formDataObj = new FormData();
        
        // Add text fields
        formDataObj.append('first_name', document.getElementById('profileFirstName').value);
        formDataObj.append('last_name', document.getElementById('profileLastName').value);
        formDataObj.append('phone_number', document.getElementById('profilePhone').value);
        formDataObj.append('location', document.getElementById('profileLocation').value);
        formDataObj.append('bio', document.getElementById('profileBio').value);
        
        // Add resume file if selected
        const resumeFile = document.getElementById('profileResume').files[0];
        if (resumeFile) {
            formDataObj.append('resume', resumeFile);
        }
        
        // Map form values to backend field names for validation
        const formData = {
            first_name: document.getElementById('profileFirstName').value,
            last_name: document.getElementById('profileLastName').value,
            phone_number: document.getElementById('profilePhone').value,
            location: document.getElementById('profileLocation').value,
            bio: document.getElementById('profileBio').value
        };

        // Inline phone validation with clear message
        const phoneInput = document.getElementById('profilePhone');
        const phone = formData.phone_number?.trim();
        const phoneRegex = /^[+\d][\d\s\-()]{6,19}$/; // allows +, digits, space, dash, parentheses; total 7-20 chars
        if (phone && !phoneRegex.test(phone)) {
            this.setInlineError(phoneInput, 'Please enter a valid phone number (digits, +, -, spaces).');
            this.showError('Invalid phone number format');
            return;
        } else {
            this.setInlineError(phoneInput, '');
        }

        try {
            // Determine if we need to send as FormData (file upload) or JSON
            let requestBody, contentType;
            
            if (resumeFile) {
                // File upload - use FormData
                requestBody = formDataObj;
                contentType = null; // Let browser set multipart/form-data
            } else {
                // No file - use JSON
                requestBody = JSON.stringify(formData);
                contentType = 'application/json';
            }
            
            const headers = {
                'X-CSRFToken': this.csrfToken,
                'Authorization': `Token ${localStorage.getItem('token')}`
            };
            
            if (contentType) {
                headers['Content-Type'] = contentType;
            }
            
            const response = await fetch(`${this.apiBaseUrl}/users/update_profile/`, {
                method: 'PUT',
                headers: headers,
                body: requestBody
            });

            if (response.ok) {
                const updatedUser = await response.json();
                this.currentUser = updatedUser;
                localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        this.showSuccess('Profile updated successfully!');
                this.renderUserProfile();
            } else {
                let msg = 'Failed to update profile';
                try { const errorData = await response.json(); msg = errorData.message || JSON.stringify(errorData); } catch (_) {}
                this.showError(msg);
            }
        } catch (error) {
            console.error('Profile update error:', error);
            this.showError('An error occurred while updating profile');
        }
    }

    setInlineError(inputEl, message) {
        if (!inputEl) return;
        let err = inputEl.nextElementSibling;
        const isErrorEl = err && err.classList && err.classList.contains('error-inline');
        if (!isErrorEl) {
            err = document.createElement('div');
            err.className = 'error-inline';
            inputEl.parentNode.insertBefore(err, inputEl.nextSibling);
        }
        err.textContent = message || '';
        err.style.display = message ? 'block' : 'none';
        if (message) {
            inputEl.classList.add('error-input');
        } else {
            inputEl.classList.remove('error-input');
        }
    }

    async handleLogout(e) {
        e.preventDefault();
        
        try {
            // Call backend logout endpoint
            const response = await fetch(`${this.apiBaseUrl}/users/logout/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.csrfToken
                }
            });

            // Clear local storage regardless of response
        localStorage.removeItem('currentUser');
            localStorage.removeItem('token');
        this.currentUser = null;
        this.isCompanyAdmin = false;
        
            if (response.ok) {
        this.showSuccess('Logged out successfully!');
            } else {
                console.log('Backend logout failed, but local logout completed');
            }
        
            // Redirect to home page after a short delay
        setTimeout(() => {
                window.location.href = '/';
            }, 1500);
            
        } catch (error) {
            console.error('Error during logout:', error);
            
            // Even if there's an error, clear local storage and redirect
            localStorage.removeItem('currentUser');
            localStorage.removeItem('token');
            this.currentUser = null;
            this.isCompanyAdmin = false;
            
            this.showSuccess('Logged out successfully!');
            
            setTimeout(() => {
                window.location.href = '/';
        }, 1500);
        }
    }

    // UI Methods
    toggleCompanyField(e) {
        const companyField = document.getElementById('companyNameField');
        const companyNameInput = document.getElementById('companyName');
        
        if (e.target.checked) {
            companyField.style.display = 'block';
            companyNameInput.required = true;
        } else {
            companyField.style.display = 'none';
            companyNameInput.required = false;
            companyNameInput.value = '';
        }
    }

    displayFormErrors(errors) {
        this.clearFormErrors();
        
        Object.keys(errors).forEach(field => {
            const errorElement = document.getElementById(field + 'Error');
            if (errorElement) {
                errorElement.textContent = errors[field];
                errorElement.style.display = 'block';
                errorElement.style.opacity = '1';
            }
        });
    }

    clearFormErrors() {
        const errorElements = document.querySelectorAll('.error-message');
        errorElements.forEach(element => {
            element.textContent = '';
            element.style.display = 'none';
            element.style.opacity = '0';
        });
    }

    setupRealTimeValidation(form) {
        const inputs = form.querySelectorAll('input[required]');
        inputs.forEach(input => {
            input.addEventListener('input', () => this.validateField(input));
            input.addEventListener('blur', () => this.validateField(input));
        });

        // Special handling for password fields
        const passwordInput = form.querySelector('#password');
        if (passwordInput) {
            passwordInput.addEventListener('input', () => this.validatePasswordStrength(passwordInput));
        }

        const confirmPasswordInput = form.querySelector('#confirmPassword');
        if (confirmPasswordInput) {
            confirmPasswordInput.addEventListener('input', () => this.validateConfirmPassword(confirmPasswordInput));
        }
    }

    validateField(input) {
        const fieldName = input.id;
        const value = input.value.trim();
        const errorElement = document.getElementById(fieldName + 'Error');
        
        if (!errorElement) return;

        let errorMessage = '';
        let isValid = true;

        switch (fieldName) {
            case 'username':
                if (!value) {
                    errorMessage = 'Username is required';
                    isValid = false;
                } else if (value.length < 3) {
                    errorMessage = 'Username must be at least 3 characters long';
                    isValid = false;
                }
                break;
            case 'email':
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!value) {
                    errorMessage = 'Email is required';
                    isValid = false;
                } else if (!emailRegex.test(value)) {
                    errorMessage = 'Please enter a valid email address';
                    isValid = false;
                }
                break;
            case 'password':
                if (!value) {
                    errorMessage = 'Password is required';
                    isValid = false;
                } else if (value.length < 8) {
                    errorMessage = 'Password must be at least 8 characters long';
                    isValid = false;
                }
                break;
            case 'confirmPassword':
                const password = document.getElementById('password')?.value;
                if (!value) {
                    errorMessage = 'Please confirm your password';
                    isValid = false;
                } else if (password && value !== password) {
                    errorMessage = 'Passwords do not match';
                    isValid = false;
                }
                break;
            case 'companyName':
                const isCompanyAdmin = document.getElementById('isCompanyAdmin')?.checked;
                if (isCompanyAdmin && !value) {
                    errorMessage = 'Company name is required for company administrators';
                    isValid = false;
                }
                break;
        }

        this.displayFieldError(errorElement, errorMessage, isValid);
        this.updateInputStyle(input, isValid);
    }

    validatePasswordStrength(input) {
        const value = input.value;
        const strengthElement = document.getElementById('passwordStrength');
        if (!strengthElement) return;

        let strength = 0;
        let message = '';
        let color = '';

        if (value.length >= 8) strength++;
        if (/[a-z]/.test(value)) strength++;
        if (/[A-Z]/.test(value)) strength++;
        if (/[0-9]/.test(value)) strength++;
        if (/[^A-Za-z0-9]/.test(value)) strength++;

        switch (strength) {
            case 0:
            case 1:
                message = 'Very Weak';
                color = '#dc3545';
                break;
            case 2:
                message = 'Weak';
                color = '#fd7e14';
                break;
            case 3:
                message = 'Fair';
                color = '#ffc107';
                break;
            case 4:
                message = 'Good';
                color = '#28a745';
                break;
            case 5:
                message = 'Strong';
                color = '#20c997';
                break;
        }

        strengthElement.textContent = message;
        strengthElement.style.color = color;
        strengthElement.style.display = value ? 'block' : 'none';
    }

    validateConfirmPassword(input) {
        const password = document.getElementById('password')?.value;
        const value = input.value;
        const errorElement = document.getElementById('confirmPasswordError');
        
        if (!errorElement) return;

        let errorMessage = '';
        let isValid = true;

        if (!value) {
            errorMessage = 'Please confirm your password';
            isValid = false;
        } else if (password && value !== password) {
            errorMessage = 'Passwords do not match';
            isValid = false;
        }

        this.displayFieldError(errorElement, errorMessage, isValid);
        this.updateInputStyle(input, isValid);
    }

    displayFieldError(errorElement, message, isValid) {
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = isValid ? 'none' : 'block';
            errorElement.style.opacity = isValid ? '0' : '1';
        }
    }

    updateInputStyle(input, isValid) {
        if (isValid) {
            input.classList.remove('error-input');
            input.classList.add('valid-input');
        } else {
            input.classList.remove('valid-input');
            input.classList.add('error-input');
        }
    }

    // Password toggle functionality
    togglePasswordVisibility(inputId) {
        const input = document.getElementById(inputId);
        const toggleBtn = input.nextElementSibling;
        const eyeIcon = toggleBtn.querySelector('.eye-icon');
        
        if (input.type === 'password') {
            input.type = 'text';
            eyeIcon.textContent = '🙈';
            eyeIcon.title = 'Hide password';
        } else {
            input.type = 'password';
            eyeIcon.textContent = '👁️';
            eyeIcon.title = 'Show password';
        }
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 6px;
            color: white;
            font-weight: 500;
            z-index: 3000;
            animation: slideIn 0.3s ease-out;
            ${type === 'error' ? 'background-color: #dc3545;' : 'background-color: #28a745;'}
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 5000);
    }

    // Job Management Methods
    searchJobs() {
        const titleSearch = document.getElementById('jobTitleSearch')?.value || '';
        const experienceSearch = document.getElementById('experienceSearch')?.value || '';
        const statusFilter = document.getElementById('statusFilter')?.value || '';
        const experienceFilter = document.getElementById('experienceFilter')?.value || '';

        let filteredJobs = this.jobs.filter(job => {
            const titleMatch = !titleSearch || job.title.toLowerCase().includes(titleSearch.toLowerCase());
            const experienceMatch = !experienceSearch || job.experience_level.toLowerCase().includes(experienceSearch.toLowerCase());
            const statusMatch = !statusFilter || job.status === statusFilter;
            const experienceFilterMatch = !experienceFilter || job.experience_level === experienceFilter;
            
            return titleMatch && experienceMatch && statusMatch && experienceFilterMatch;
        });

        this.displayJobs(filteredJobs);
        this.updateJobsCount(filteredJobs.length);
    }

    searchJobsFromHome() {
        const titleSearch = document.getElementById('jobSearch')?.value || '';
        const experienceSearch = document.getElementById('experienceSearch')?.value || '';

        if (!titleSearch && !experienceSearch) {
            this.showError('Please enter a job title or experience level to search');
            return;
        }

        let filteredJobs = this.jobs.filter(job => {
            const titleMatch = !titleSearch || job.title.toLowerCase().includes(titleSearch.toLowerCase());
            const experienceMatch = !experienceSearch || job.experience_level.toLowerCase().includes(experienceSearch.toLowerCase());
            
            return titleMatch && experienceMatch;
        });

        if (filteredJobs.length === 0) {
            this.showError('No jobs found matching your search criteria');
            return;
        }

        // Store search results and redirect to jobs page
        localStorage.setItem('searchResults', JSON.stringify(filteredJobs));
        localStorage.setItem('searchQuery', JSON.stringify({ title: titleSearch, experience: experienceSearch }));
        window.location.href = '/jobs/';
    }

    displayJobs(jobs) {
        const jobsGrid = document.getElementById('jobsGrid');
        if (!jobsGrid) return;

        if (jobs.length === 0) {
            jobsGrid.innerHTML = '<p class="text-center">No jobs found matching your criteria.</p>';
            return;
        }

        const startIndex = (this.currentPage - 1) * this.jobsPerPage;
        const endIndex = startIndex + this.jobsPerPage;
        const paginatedJobs = jobs.slice(startIndex, endIndex);

        jobsGrid.innerHTML = paginatedJobs.map(job => this.createJobCard(job)).join('');
        // Update save button labels after rendering
        this.updateSaveButtons();
        
        this.createPagination(jobs.length);
    }

    createJobCard(job) {
        return `
            <div class="job-card fade-in">
                <h3 class="job-title">${job.title}</h3>
                <p class="company-name">${job.company.company_name || job.company}</p>
                <div class="job-meta">
                    <span>$${job.min_salary} - $${job.max_salary}</span>
                    <span>${job.experience_level} level</span>
                    <span>${job.location}</span>
                    <span class="status-${job.status}">${job.status}</span>
                </div>
                <p class="job-description">${job.description.substring(0, 150)}...</p>
                <div class="job-actions">
                    <a href="/job-detail/?id=${job.id}" class="btn btn-primary">View Details</a>
                    ${!this.isCompanyAdmin ? `<button class="btn btn-secondary save-job-btn" data-job-id="${job.id}" onclick="jobFinder.saveJob(${job.id}, this)">Save Job</button>` : ''}
                </div>
            </div>
        `;
    }

    createPagination(totalJobs) {
        const pagination = document.getElementById('pagination');
        if (!pagination) return;

        const totalPages = Math.ceil(totalJobs / this.jobsPerPage);
        
        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '<div class="pagination-controls">';
        
        if (this.currentPage > 1) {
            paginationHTML += `<button class="btn btn-secondary" onclick="jobFinder.goToPage(${this.currentPage - 1})">Previous</button>`;
        }
        
        for (let i = 1; i <= totalPages; i++) {
            if (i === this.currentPage) {
                paginationHTML += `<button class="btn btn-primary" disabled>${i}</button>`;
            } else {
                paginationHTML += `<button class="btn btn-secondary" onclick="jobFinder.goToPage(${i})">${i}</button>`;
            }
        }
        
        if (this.currentPage < totalPages) {
            paginationHTML += `<button class="btn btn-secondary" onclick="jobFinder.goToPage(${this.currentPage + 1})">Next</button>`;
        }
        
        paginationHTML += '</div>';
        pagination.innerHTML = paginationHTML;
    }

    goToPage(page) {
        this.currentPage = page;
        this.searchJobs();
    }

    updateJobsCount(count) {
        const jobsCountElement = document.getElementById('jobsCount');
        if (jobsCountElement) {
            jobsCountElement.textContent = count;
        }
    }

    // Modal Methods
    openJobModal(jobId = null) {
        console.log('=== openJobModal Debug ===');
        console.log('Called with jobId:', jobId, 'type:', typeof jobId);
        console.log('Current user:', this.currentUser?.username);
        console.log('Is company admin:', this.isCompanyAdmin);
        console.log('Available jobs count:', this.jobs.length);
        console.log('Available jobs:', this.jobs);
        console.log('Jobs array type:', Array.isArray(this.jobs));
        
        const modal = document.getElementById('jobModal');
        const modalTitle = document.getElementById('modalTitle');
        const jobForm = document.getElementById('jobForm');
        
        console.log('Modal elements found:', {
            modal: !!modal,
            modalTitle: !!modalTitle,
            jobForm: !!jobForm
        });
        
        if (!modal || !modalTitle || !jobForm) {
            console.error('Required modal elements not found');
            return;
        }
        
        if (jobId) {
            // Convert jobId to number if it's a string
            const numericJobId = parseInt(jobId);
            console.log('Looking for job with ID:', numericJobId);
            console.log('Job ID type after conversion:', typeof numericJobId);
            
            // Check if jobs array is empty or undefined
            if (!this.jobs || this.jobs.length === 0) {
                console.error('Jobs array is empty or undefined!');
                console.log('Jobs array:', this.jobs);
                console.log('Jobs array type:', typeof this.jobs);
                
                // Try to get job data from the button that was clicked
                const clickedButton = event?.target?.closest('button');
                if (clickedButton && clickedButton.dataset.jobData) {
                    try {
                        const jobData = JSON.parse(clickedButton.dataset.jobData);
                        console.log('✅ Found job data from button:', jobData);
                        modalTitle.textContent = 'Edit Job';
                        this.populateJobForm(jobData);
                        const hiddenId = document.getElementById('jobId');
                        if (hiddenId) hiddenId.value = jobData.id;
                        modal.style.display = 'block';
                        return;
                    } catch (parseError) {
                        console.error('Failed to parse job data from button:', parseError);
                    }
                }
                
                console.error('No job data available for editing');
                return;
            }
            
            const job = this.jobs.find(j => {
                console.log('Checking job:', j, 'ID:', j.id, 'Type:', typeof j.id);
                return j.id === numericJobId;
            });
            
            console.log('Found job:', job);
            
            if (job) {
                console.log('✅ Successfully found job for editing:', job);
                console.log('Setting modal title to "Edit Job"');
                modalTitle.textContent = 'Edit Job';
                console.log('Modal title after setting:', modalTitle.textContent);
                this.populateJobForm(job);
                const hiddenId = document.getElementById('jobId');
                if (hiddenId) hiddenId.value = job.id;
                console.log('Hidden job ID set to:', job.id);
            } else {
                console.error('❌ Job not found for editing!');
                console.error('JobId:', numericJobId);
                console.error('Available job IDs:', this.jobs.map(j => j.id));
                console.error('Available job titles:', this.jobs.map(j => j.title));
                
                // Fallback to add new job if job not found
                modalTitle.textContent = 'Add New Job';
                jobForm.reset();
                const hiddenId = document.getElementById('jobId');
                if (hiddenId) hiddenId.value = '';
            }
        } else {
            console.log('Opening modal for new job');
            modalTitle.textContent = 'Add New Job';
            jobForm.reset();
            const hiddenId = document.getElementById('jobId');
            if (hiddenId) hiddenId.value = '';
        }
        
        console.log('About to display modal with title:', modalTitle.textContent);
        modal.style.display = 'block';
        console.log('=== End openJobModal Debug ===');
        console.log('Modal displayed with title:', modalTitle.textContent);
        console.log('Modal visible:', modal.style.display);
    }

    openApplicationModal() {
        const modal = document.getElementById('applicationModal');
        const modalJobTitle = document.getElementById('modalJobTitle');
        
        const urlParams = new URLSearchParams(window.location.search);
        const jobId = urlParams.get('id');
        const job = this.jobs.find(j => j.id === jobId);
        
        if (job) {
            this.currentJobId = job.id;
            this.currentJobTitle = job.title;
            modalJobTitle.textContent = job.title;
            modal.style.display = 'block';
        }
    }

    closeModal(modal) {
        if (modal) {
            modal.style.display = 'none';
        }
    }

    populateJobForm(job) {
        console.log('=== populateJobForm Debug ===');
        console.log('Job object received:', job);
        console.log('Job type:', typeof job);
        console.log('Job keys:', Object.keys(job));
        console.log('Job ID:', job.id, 'Type:', typeof job.id);
        console.log('Job Title:', job.title);
        console.log('Job Description:', job.description);
        
        // Basic job information
        const titleEl = document.getElementById('jobTitle');
        const minSalaryEl = document.getElementById('jobMinSalary');
        const maxSalaryEl = document.getElementById('jobMaxSalary');
        const experienceEl = document.getElementById('jobExperience');
        const statusEl = document.getElementById('jobStatus');
        const locationEl = document.getElementById('jobLocation');
        const descriptionEl = document.getElementById('jobDescription');
        const requirementsEl = document.getElementById('jobRequirements');
        const responsibilitiesEl = document.getElementById('jobResponsibilities');
        const benefitsEl = document.getElementById('jobBenefits');
        const employmentTypeEl = document.getElementById('jobEmploymentType');
        const isRemoteEl = document.getElementById('jobIsRemote');
        
        console.log('Form elements found:', {
            titleEl: !!titleEl,
            minSalaryEl: !!minSalaryEl,
            maxSalaryEl: !!maxSalaryEl,
            experienceEl: !!experienceEl,
            statusEl: !!statusEl,
            locationEl: !!locationEl,
            descriptionEl: !!descriptionEl,
            requirementsEl: !!requirementsEl,
            responsibilitiesEl: !!responsibilitiesEl,
            benefitsEl: !!benefitsEl,
            employmentTypeEl: !!employmentTypeEl,
            isRemoteEl: !!isRemoteEl
        });
        
        // Set values with logging
        if (titleEl) {
            titleEl.value = job.title || '';
            console.log('✅ Set jobTitle to:', job.title);
        } else {
            console.error('❌ titleEl not found');
        }
        
        if (minSalaryEl) {
            minSalaryEl.value = job.min_salary || '';
            console.log('✅ Set jobMinSalary to:', job.min_salary);
        } else {
            console.error('❌ minSalaryEl not found');
        }
        
        if (maxSalaryEl) {
            maxSalaryEl.value = job.max_salary || '';
            console.log('✅ Set jobMaxSalary to:', job.max_salary);
        } else {
            console.error('❌ maxSalaryEl not found');
        }
        
        if (experienceEl) {
            experienceEl.value = job.experience_level || '';
            console.log('✅ Set jobExperience to:', job.experience_level);
        } else {
            console.error('❌ experienceEl not found');
        }
        
        if (statusEl) {
            statusEl.value = job.status || 'open';
            console.log('✅ Set jobStatus to:', job.status);
        } else {
            console.error('❌ statusEl not found');
        }
        
        if (locationEl) {
            locationEl.value = job.location || '';
            console.log('✅ Set jobLocation to:', job.location);
        }
        
        if (descriptionEl) {
            descriptionEl.value = job.description || '';
            console.log('✅ Set jobDescription to:', job.description);
        } else {
            console.error('❌ descriptionEl not found');
        }
        
        if (requirementsEl) {
            requirementsEl.value = job.requirements || '';
            console.log('✅ Set jobRequirements to:', job.requirements);
        } else {
            console.error('❌ requirementsEl not found');
        }
        
        if (responsibilitiesEl) {
            responsibilitiesEl.value = job.responsibilities || '';
            console.log('✅ Set jobResponsibilities to:', job.responsibilities);
        } else {
            console.error('❌ responsibilitiesEl not found');
        }
        
        if (benefitsEl) {
            benefitsEl.value = job.benefits || '';
            console.log('✅ Set jobBenefits to:', job.benefits);
        } else {
            console.error('❌ benefitsEl not found');
        }
        
        if (employmentTypeEl) {
            employmentTypeEl.value = job.employment_type || 'full_time';
            console.log('✅ Set jobEmploymentType to:', job.employment_type);
        } else {
            console.error('❌ employmentTypeEl not found');
        }
        
        if (isRemoteEl) {
            isRemoteEl.checked = job.is_remote || false;
            console.log('✅ Set jobIsRemote to:', job.is_remote);
        } else {
            console.error('❌ isRemoteEl not found');
        }
        
        console.log('=== Job form population completed ===');
    }

    switchTab(e) {
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.tab-content');
        
        tabBtns.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));
        
        e.target.classList.add('active');
        const targetTab = e.target.getAttribute('data-tab');
        const targetId = `${targetTab}-tab`;
        const targetEl = document.getElementById(targetId) || document.getElementById(targetTab);
        if (targetEl) targetEl.classList.add('active');

        // When opening profile, ensure fields are rendered from latest user data
        if (targetTab === 'profile') {
            this.renderUserProfile();
        }
    }

    async loadCompanyDashboard() {
        if (!this.currentUser || !this.isCompanyAdmin) {
            console.log('[Dashboard] Skipping company dashboard load - user:', this.currentUser?.username, 'isCompanyAdmin:', this.isCompanyAdmin);
            return;
        }

        // Prevent multiple simultaneous loads
        if (this.isLoadingCompanyDashboard) {
            console.log('[Dashboard] Company dashboard already loading, skipping...');
            return;
        }
        
        this.isLoadingCompanyDashboard = true;

        try {
            console.log('[Dashboard] Loading company dashboard for user:', this.currentUser);
            console.log('[Dashboard] User type:', this.currentUser.user_type, 'isCompanyAdmin:', this.isCompanyAdmin);
            
            // Update header immediately
            const nameEl = document.getElementById('companyName');
            if (nameEl) {
                const displayName = this.currentUser.company_name || this.currentUser.username || 'Company';
                nameEl.textContent = displayName;
            }

            // Load ALL jobs (open + closed) for this company by passing empty status
            const response = await fetch(`${this.apiBaseUrl}/jobs/?company=${this.currentUser.id}&status=`, {
                headers: {
                    'Authorization': `Token ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                const companyJobs = await response.json();
                console.log('[Dashboard] Company jobs response:', companyJobs);
                // Display jobs and stats
                const jobsList = companyJobs.results || companyJobs;
                
                // Store jobs in the main jobs array for editing
                this.jobs = jobsList;
                console.log('[Dashboard] Stored jobs in this.jobs:', this.jobs);
                console.log('[Dashboard] Jobs array length:', this.jobs.length);
                console.log('[Dashboard] Jobs array type:', Array.isArray(this.jobs));
                console.log('[Dashboard] Job IDs:', this.jobs.map(j => ({ id: j.id, title: j.title, idType: typeof j.id })));
                
                // Validate job data structure
                if (this.jobs.length > 0) {
                    const firstJob = this.jobs[0];
                    console.log('[Dashboard] First job structure:', {
                        id: firstJob.id,
                        idType: typeof firstJob.id,
                        title: firstJob.title,
                        hasRequiredFields: !!(firstJob.title && firstJob.description)
                    });
                } else {
                    console.warn('[Dashboard] No jobs found in jobsList');
                }
                
                this.displayCompanyJobs(jobsList);
                this.updateCompanyDashboardStats(jobsList);
            } else {
                console.warn('[Dashboard] Failed to load company jobs, status:', response.status);
            }
        } catch (error) {
            console.error('Error loading company dashboard:', error);
        } finally {
            this.isLoadingCompanyDashboard = false;
        }
    }

    displayCompanyJobs(jobs) {
        const jobsContainer = document.getElementById('companyJobs');
        if (!jobsContainer) return;

        if (jobs.length === 0) {
            jobsContainer.innerHTML = '<p>No jobs posted yet.</p>';
            return;
        }

        jobsContainer.innerHTML = jobs.map(job => `
            <div class="job-item">
                <h4>${job.title}</h4>
                <div class="job-meta">
                    <span class="status-${job.status}">${job.status === 'open' ? 'active' : 'inactive'}</span>
                    <span>${job.location || 'Location N/A'}</span>
                    <span>$${job.min_salary} - $${job.max_salary}</span>
                    <span>Posted: ${new Date(job.posted_date).toLocaleDateString()}</span>
                </div>
                <div class="job-actions">
                    <label style="display:flex;align-items:center;gap:0.4rem;">
                        <input type="checkbox" 
                               ${job.status === 'open' ? 'checked' : ''} 
                               onchange="jobFinder.toggleJobStatus(${job.id}, this.checked)"
                               data-job-id="${job.id}"
                               class="status-toggle">
                        Active
                    </label>
                    <a href="/job-detail/?id=${job.id}" class="btn btn-secondary">View</a>
                    <button onclick="jobFinder.openJobModal(${job.id})" class="btn btn-primary" data-job-id="${job.id}" data-job-title="${job.title}" data-job-data='${JSON.stringify(job).replace(/'/g, "&apos;")}'>Edit</button>
                    <button onclick="jobFinder.deleteJob(${job.id})" class="btn btn-danger">Delete</button>
                </div>
                </div>
            `).join('');
        }

    updateCompanyDashboardStats(companyJobs) {
        const statsContainer = document.getElementById('dashboardStats');
        if (!statsContainer) return;

        const totalPosted = companyJobs.length;
        const activeCount = companyJobs.filter(j => j.status === 'open').length;

        statsContainer.innerHTML = `
            <div class="stat-card">
                <h3>${totalPosted}</h3>
                <p>Jobs Posted</p>
            </div>
            <div class="stat-card">
                <h3>${activeCount}</h3>
                <p>Active Jobs</p>
            </div>
        `;
    }

    // Show a custom confirm dialog
    showConfirm({ title = 'Confirm', message = 'Are you sure?', confirmText = 'Yes', cancelText = 'No', confirmType = 'primary', onConfirm = null } = {}) {
        const overlay = document.createElement('div');
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.4);z-index:4000;display:flex;align-items:center;justify-content:center;padding:1rem;';
        const dialog = document.createElement('div');
        dialog.style.cssText = 'background:#fff;border-radius:12px;max-width:520px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,0.2);overflow:hidden;';
        dialog.innerHTML = `
            <div style="padding:1rem 1.25rem;border-bottom:1px solid #eee;"><h3 style="margin:0;font-size:1.25rem;">${title}</h3></div>
            <div style="padding:1.25rem;line-height:1.6;color:#333;">${message}</div>
            <div style="padding:0.75rem 1.25rem;display:flex;justify-content:flex-end;gap:0.5rem;background:#fafafa;border-top:1px solid #eee;">
                <button id="confirmOkBtn" class="btn ${confirmType === 'danger' ? 'btn-danger' : 'btn-primary'}">${confirmText}</button>
                <button id="confirmCancelBtn" class="btn btn-secondary">${cancelText}</button>
            </div>`;
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);
        const cleanup = () => overlay.remove();
        dialog.querySelector('#confirmCancelBtn').addEventListener('click', cleanup);
        dialog.querySelector('#confirmOkBtn').addEventListener('click', async () => {
            try { if (onConfirm) await onConfirm(); } finally { cleanup(); }
        });
        overlay.addEventListener('click', (e) => { if (e.target === overlay) cleanup(); });
    }

    // Toggle job active status open/closed
    async toggleJobStatus(jobId, isActive) {
        try {
            const newStatus = isActive ? 'open' : 'closed';
            console.log(`Toggling job ${jobId} status to: ${newStatus}`);
            
            const response = await fetch(`${this.apiBaseUrl}/jobs/${jobId}/`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.csrfToken,
                    'Authorization': `Token ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ status: newStatus })
            });
            
            if (response.ok) {
                this.showSuccess(`Job marked as ${newStatus}`);
                
                // Update the job status in the local jobs array instead of reloading everything
                const jobIndex = this.jobs.findIndex(j => j.id === parseInt(jobId));
                if (jobIndex !== -1) {
                    this.jobs[jobIndex].status = newStatus;
                    console.log(`Updated local job ${jobId} status to: ${newStatus}`);
                    
                    // Update the checkbox state immediately
                    this.updateJobCheckboxState(jobId, isActive);
                    
                    // Refresh only the company dashboard display without reloading jobs
                    this.refreshCompanyDashboardDisplay();
                }
            } else {
                const err = await response.json();
                this.showError(err.message || 'Failed to update status');
            }
        } catch (error) {
            console.error('Error toggling job status:', error);
            this.showError('An error occurred while updating status');
        }
    }

    // Refresh company dashboard display without reloading jobs
    refreshCompanyDashboardDisplay() {
        console.log('Refreshing company dashboard display with existing jobs:', this.jobs);
        
        // Update the display with current jobs data
        this.displayCompanyJobs(this.jobs);
        this.updateCompanyDashboardStats(this.jobs);
        
        // Update the header if needed
        const nameEl = document.getElementById('companyName');
        if (nameEl && this.currentUser) {
            const displayName = this.currentUser.company_name || this.currentUser.username || 'Company';
            nameEl.textContent = displayName;
        }
    }

    // Update checkbox state for a specific job
    updateJobCheckboxState(jobId, isActive) {
        const checkbox = document.querySelector(`input[data-job-id="${jobId}"].status-toggle`);
        if (checkbox) {
            checkbox.checked = isActive;
            console.log(`Updated checkbox state for job ${jobId} to: ${isActive}`);
        }
    }

    async loadUserDashboard() {
        if (!this.currentUser || this.isCompanyAdmin) return;

        try {
            const response = await fetch(`${this.apiBaseUrl}/applications/`, {
                headers: {
                    'Authorization': `Token ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                const applications = await response.json();
                this.displayUserApplications(applications);
            }
        } catch (error) {
            console.error('Error loading user dashboard:', error);
        }

        // Only load user details if we don't already have them
        if (!this.currentUser.first_name && !this.currentUser.last_name) {
            await this.loadMe();
        }
        this.renderUserProfile();
    }

    async loadMe() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/users/me/`, {
                headers: { 'Authorization': `Token ${localStorage.getItem('token')}` }
            });
            if (response.ok) {
                const me = await response.json();
                console.log('loadMe response:', me);
                
                // Persist latest user details
                this.currentUser = me;
                localStorage.setItem('currentUser', JSON.stringify(me));
                
                // Ensure profile object exists shape-wise to render values
                if (!this.currentUser.profile) this.currentUser.profile = {};
                if (!this.currentUser.company_profile) this.currentUser.company_profile = {};
                
                console.log('Updated currentUser:', this.currentUser);
            }
        } catch (e) {
            console.error('Failed to load current user details', e);
        }
    }

    renderUserProfile() {
        const nameEl = document.getElementById('userName');
        if (nameEl && this.currentUser) {
            let displayName = 'User';
            
            // Validate user data structure
            if (!this.currentUser || typeof this.currentUser !== 'object') {
                console.error('Invalid currentUser in renderUserProfile:', this.currentUser);
                return;
            }
            
            // Check if we have a first name or last name
            if (this.currentUser.first_name && typeof this.currentUser.first_name === 'string' && this.currentUser.first_name.trim()) {
                if (this.currentUser.last_name && typeof this.currentUser.last_name === 'string' && this.currentUser.last_name.trim()) {
                    displayName = `${this.currentUser.first_name.trim()} ${this.currentUser.last_name.trim()}`;
                } else {
                    displayName = this.currentUser.first_name.trim();
                }
            } else if (this.currentUser.last_name && typeof this.currentUser.last_name === 'string' && this.currentUser.last_name.trim()) {
                displayName = this.currentUser.last_name.trim();
            } else if (this.currentUser.username && typeof this.currentUser.username === 'string' && this.currentUser.username.trim()) {
                displayName = this.currentUser.username;
            }
            
            // Debug logging
            console.log('renderUserProfile called with:', {
                currentUser: this.currentUser,
                displayName: displayName,
                currentTextContent: nameEl.textContent,
                willUpdate: nameEl.textContent !== displayName
            });
            
            // Detailed user data inspection
            console.log('User data details:', {
                first_name: this.currentUser.first_name,
                first_name_type: typeof this.currentUser.first_name,
                first_name_length: this.currentUser.first_name ? this.currentUser.first_name.length : 'N/A',
                last_name: this.currentUser.last_name,
                last_name_type: typeof this.currentUser.last_name,
                last_name_length: this.currentUser.last_name ? this.currentUser.last_name.length : 'N/A',
                username: this.currentUser.username,
                username_type: typeof this.currentUser.username,
                username_length: this.currentUser.username ? this.currentUser.username.length : 'N/A'
            });
            
            // Check if there are any child nodes that might be causing issues
            console.log('userName element children:', nameEl.childNodes);
            console.log('userName element innerHTML:', nameEl.innerHTML);
            
            // Only update if the content is different to prevent unnecessary DOM updates
            if (nameEl.textContent !== displayName) {
                // Clear any existing content first
                nameEl.innerHTML = '';
                nameEl.textContent = displayName;
                console.log('Updated userName element to:', displayName);
            }
        }

        const firstName = document.getElementById('profileFirstName');
        const lastName = document.getElementById('profileLastName');
        const email = document.getElementById('profileEmail');
        const phone = document.getElementById('profilePhone');
        const location = document.getElementById('profileLocation');
        const bio = document.getElementById('profileBio');

        if (this.currentUser) {
            console.log('Populating profile form with user data:', this.currentUser);
            
            // Populate basic user fields
            if (firstName) firstName.value = this.currentUser.first_name || '';
            if (lastName) lastName.value = this.currentUser.last_name || '';
            if (email) email.value = this.currentUser.email || '';
            
            // Get profile data (check both profile and company_profile)
            const profile = this.currentUser.profile || this.currentUser.company_profile || {};
            console.log('Profile object:', profile);
            
            // Log all possible profile-related fields in the user data
            console.log('All user data fields:', Object.keys(this.currentUser));
            console.log('Profile fields:', profile ? Object.keys(profile) : 'No profile object');
            
            // Check for nested profile structures
            if (this.currentUser.user_profile) {
                console.log('Found user_profile:', this.currentUser.user_profile);
            }
            if (this.currentUser.company_profile) {
                console.log('Found company_profile:', this.currentUser.company_profile);
            }
            
            // Populate profile-specific fields with comprehensive fallback logic
            if (phone) {
                // Check both profile object and direct user fields
                const phoneValue = profile.phone_number || this.currentUser.phone_number || '';
                console.log('Setting phone value:', phoneValue, 'from fields:', {
                    'profile.phone_number': profile.phone_number,
                    'user.phone_number': this.currentUser.phone_number
                });
                phone.value = phoneValue;
            }
            
            if (location) {
                // Check both profile object and direct user fields
                const locationValue = profile.location || this.currentUser.location || '';
                console.log('Setting location value:', locationValue);
                location.value = locationValue;
            }
            
            if (bio) {
                // Check both profile object and direct user fields
                const bioValue = profile.bio || this.currentUser.bio || '';
                console.log('Setting bio value:', bioValue);
                bio.value = bioValue;
            }
            
            // Handle resume display
            console.log('Profile data for resume:', profile);
            console.log('Resume field value:', profile.resume || profile.resume_file);
            
            // Check for resume in various possible field names (CustomUser has resume field directly)
            const resumeData = this.currentUser.resume || profile.resume || profile.resume_file || profile.cv || profile.cv_file || profile.document || profile.document_file;
            console.log('Final resume data to display:', resumeData);
            
            this.updateResumeDisplay(resumeData);
        }
        
        // Setup resume viewing event listeners
        this.setupResumeEventListeners();
    }

    updateResumeDisplay(resumeData) {
        console.log('updateResumeDisplay called with:', resumeData);
        
        const currentResumeDisplay = document.getElementById('currentResumeDisplay');
        const currentResumeName = document.getElementById('currentResumeName');
        const viewResumeBtn = document.getElementById('viewResumeBtn');
        const downloadResumeBtn = document.getElementById('downloadResumeBtn');
        
        console.log('Found elements:', {
            currentResumeDisplay: !!currentResumeDisplay,
            currentResumeName: !!currentResumeName,
            viewResumeBtn: !!viewResumeBtn,
            downloadResumeBtn: !!downloadResumeBtn
        });
        
        if (!currentResumeDisplay || !currentResumeName || !viewResumeBtn || !downloadResumeBtn) {
            console.error('Some resume display elements not found');
            return;
        }
        
        // Handle different resume data structures
        let resumeName = '';
        let resumeFile = '';
        
        if (resumeData) {
            // Django FileField structure
            if (resumeData.name) {
                resumeName = resumeData.name;
                resumeFile = resumeData.url || resumeData.file || resumeData;
            }
            // Django ImageField structure
            else if (resumeData.url) {
                resumeName = resumeData.url.split('/').pop() || 'Resume';
                resumeFile = resumeData.url;
            }
            // String URL structure
            else if (typeof resumeData === 'string') {
                resumeName = resumeData.split('/').pop() || 'Resume';
                resumeFile = resumeData;
            }
        }
        
        if (resumeName && resumeFile) {
            console.log('Resume data found, showing display:', { resumeName, resumeFile });
            // Show current resume info
            currentResumeName.textContent = resumeName;
            currentResumeDisplay.style.display = 'block';
            
            // Setup resume viewing functionality
            viewResumeBtn.onclick = () => this.viewResume(resumeFile);
            downloadResumeBtn.onclick = () => this.downloadResume(resumeFile, resumeName);
            viewResumeBtn.disabled = false;
            downloadResumeBtn.disabled = false;
        } else {
            console.log('No resume data, hiding display');
            // Hide resume display if no resume
            currentResumeDisplay.style.display = 'none';
        }
    }

    setupResumeEventListeners() {
        // Setup file input change listener to show preview
        const resumeInput = document.getElementById('profileResume');
        if (resumeInput) {
            resumeInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    // Show preview of selected file
                    const currentResumeName = document.getElementById('currentResumeName');
                    if (currentResumeName) {
                        currentResumeName.textContent = `Selected: ${file.name}`;
                        document.getElementById('currentResumeDisplay').style.display = 'block';
                    }
                }
            });
        }
    }

    viewResume(resumeFile) {
        if (!resumeFile) {
            this.showError('Resume file not available');
            return;
        }
        
        // Create a new window/tab to view the resume
        const resumeUrl = resumeFile.startsWith('http') ? resumeFile : `${window.location.origin}${resumeFile}`;
        window.open(resumeUrl, '_blank');
    }

    downloadResume(resumeFile, fileName) {
        if (!resumeFile) {
            this.showError('Resume file not available');
            return;
        }
        
        // Create download link
        const resumeUrl = resumeFile.startsWith('http') ? resumeFile : `${window.location.origin}${resumeFile}`;
        const link = document.createElement('a');
        link.href = resumeUrl;
        link.download = fileName || 'resume';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    displayUserApplications(applications) {
        const applicationsContainer = document.getElementById('userApplications');
        if (!applicationsContainer) return;

        if (!applications || (applications.results ? applications.results.length === 0 : applications.length === 0)) {
            applicationsContainer.innerHTML = `
                <div class="empty-state">
                    <h3>No Applications Yet</h3>
                    <p>You haven't applied to any jobs. When you do, they will show here.</p>
                    <a href="/jobs/" class="btn btn-primary">Find Jobs</a>
                </div>
            `;
            return;
        }

        const list = applications.results || applications;
        applicationsContainer.innerHTML = list.map(app => `
            <div class="application-item">
                <h4>${app.job.title}</h4>
                <p><strong>Company:</strong> ${app.job.company.company_name}</p>
                <p><strong>Applied:</strong> ${new Date(app.applied_date).toLocaleDateString()}</p>
                <p><strong>Status:</strong> <span class="status-${app.status}">${app.status}</span></p>
                </div>
            `).join('');
    }

    async loadJobDetail(jobId) {
        try {
            console.log('Fetching job detail for ID:', jobId);
            const response = await fetch(`${this.apiBaseUrl}/jobs/${jobId}/`);
            if (response.ok) {
                const job = await response.json();
                console.log('Job data received:', job);
                this.displayJobDetail(job);
            } else {
                console.error('Failed to load job detail, status:', response.status);
                this.displayJobDetail(null);
            }
        } catch (error) {
            console.error('Error loading job detail:', error);
            this.displayJobDetail(null);
        }
    }

    displayJobDetail(job) {
        const jobDetailContainer = document.getElementById('jobDetail');
        if (!jobDetailContainer) return;

        if (!job) {
            jobDetailContainer.innerHTML = `
                <div class="error-message">
                    <h3>Job Not Found</h3>
                    <p>The job you're looking for could not be found or has been removed.</p>
                    <a href="/jobs/" class="btn btn-primary">Back to Jobs</a>
                </div>
            `;
            return;
        }


        // Handle company name display
        let companyName = 'Unknown Company';
        if (job.company && typeof job.company === 'object') {
            companyName = job.company.company_name || job.company.name || 'Unknown Company';
        } else if (typeof job.company === 'string') {
            companyName = job.company;
        }

        jobDetailContainer.innerHTML = `
            <div class="job-detail-header">
                <h1>${job.title}</h1>
                <p class="company-name">${companyName}</p>
                <div class="job-meta">
                    <span>$${job.min_salary || job.salary} - $${job.max_salary || job.salary}</span>
                    <span>${job.experience_level || job.experience} level</span>
                    <span>${job.location || 'Location not specified'}</span>
                    <span class="status-${job.status}">${job.status}</span>
                </div>
            </div>
            <div class="job-description">
                <h3>Description</h3>
                <p>${job.description || 'No description available.'}</p>
            </div>
            <div class="job-requirements">
                <h3>Requirements</h3>
                <p>${job.requirements || 'No specific requirements listed.'}</p>
            </div>
            <div class="job-responsibilities">
                <h3>Responsibilities</h3>
                <p>${job.responsibilities || 'No specific responsibilities listed.'}</p>
            </div>
            <div class="job-benefits">
                <h3>Benefits</h3>
                <p>${job.benefits || 'No specific benefits listed.'}</p>
            </div>
            <div class="job-actions">
                ${!this.isCompanyAdmin ? `<button onclick="jobFinder.openApplicationModal()" class="btn btn-primary">Apply Now</button>` : ''}
                ${!this.isCompanyAdmin ? `<button onclick="jobFinder.saveJob(${job.id})" class="btn btn-secondary">Save Job</button>` : ''}
            </div>
        `;
    }

    async deleteJob(jobId) {
        this.showConfirm({
            title: 'Delete Job',
            message: 'Are you sure you want to delete this job? This action cannot be undone.',
            confirmText: 'Yes, Delete',
            confirmType: 'danger',
            onConfirm: async () => {
                try {
                    const response = await fetch(`${this.apiBaseUrl}/jobs/${jobId}/`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': `Token ${localStorage.getItem('token')}`
                        }
                    });

                    if (response.ok) {
            this.showSuccess('Job deleted successfully!');
                        await this.loadJobs();
                        this.loadCompanyDashboard();
                    } else {
                        this.showError('Failed to delete job');
                    }
                } catch (error) {
                    console.error('Error deleting job:', error);
                    this.showError('An error occurred while deleting the job');
                }
            }
        });
    }

    updateDashboardStats() {
        // Update dashboard statistics
        const statsContainer = document.getElementById('dashboardStats');
        if (!statsContainer) return;

        if (this.isCompanyAdmin) {
            const companyJobs = this.jobs.filter(job => job.company === this.currentUser.company_name);
            statsContainer.innerHTML = `
                <div class="stat-card">
                    <h3>${companyJobs.length}</h3>
                    <p>Jobs Posted</p>
                </div>
                <div class="stat-card">
                    <h3>${companyJobs.filter(job => job.status === 'open').length}</h3>
                    <p>Active Jobs</p>
                </div>
            `;
        } else {
            const userApplications = this.applications.filter(app => app.applicant === this.currentUser.username);
            statsContainer.innerHTML = `
                <div class="stat-card">
                    <h3>${userApplications.length}</h3>
                    <p>Applications</p>
                </div>
                <div class="stat-card">
                    <h3>${userApplications.filter(app => app.status === 'pending').length}</h3>
                    <p>Pending</p>
                </div>
            `;
        }
    }

    async loadApplications() {
        if (!this.currentUser) return;

        try {
            const response = await fetch(`${this.apiBaseUrl}/applications/`, {
                headers: {
                    'Authorization': `Token ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.applications = data.results || data;
            }
        } catch (error) {
            console.error('Error loading applications:', error);
        }
    }

    async loadSavedJobs() {
        if (!this.currentUser) {
            // Redirect to login if not authenticated
            window.location.href = '/login/';
            return;
        }
        
        // Company users don't need saved jobs functionality
        if (this.isCompanyAdmin) {
            console.log('Company user - saved jobs not applicable');
            this.showError('Company users cannot access saved jobs');
            // Redirect to company dashboard
            setTimeout(() => {
                window.location.href = '/company-dashboard/';
            }, 2000);
            return;
        }

        try {
            // Use SavedJobViewSet endpoint
            const response = await fetch(`${this.apiBaseUrl}/saved-jobs/`, {
                headers: {
                    'Authorization': `Token ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.savedJobs = data.results || data;
                this.savedJobIds = new Set(this.savedJobs.map(sj => (sj.job ? sj.job.id : sj.id)));
                this.displaySavedJobs();
                this.updateSaveButtons();
            }
        } catch (error) {
            console.error('Error loading saved jobs:', error);
        }
    }

    displaySavedJobs() {
        const savedJobsContainer = document.getElementById('savedJobsList');
        if (!savedJobsContainer) return;

        if (this.savedJobs.length === 0) {
            const actions = document.querySelector('.tab-actions');
            if (actions) actions.style.display = 'none';
            savedJobsContainer.innerHTML = `
                <div class="empty-state">
                    <h3>No Saved Jobs Yet</h3>
                    <p>You haven't saved any jobs yet. Start browsing and save jobs you're interested in!</p>
                    <a href="/jobs/" class="btn btn-primary">Browse Jobs</a>
                </div>
            `;
            return;
        }

        // savedJobs are objects with shape { id, job: { ... }, ... }
        const actions = document.querySelector('.tab-actions');
        if (actions) actions.style.display = '';
        savedJobsContainer.innerHTML = this.savedJobs.map(saved => {
            const job = saved.job || saved; // fallback if API returns flat job
            const jobId = job.id || saved.job_id || saved.id;
            const companyName = job.company?.company_name || job.company || '';
            return `
            <div class="saved-job-item">
                <h4>${job.title}</h4>
                <p><strong>Company:</strong> ${companyName}</p>
                <p><strong>Salary:</strong> $${job.min_salary} - $${job.max_salary}</p>
                <p><strong>Location:</strong> ${job.location}</p>
                <div class="job-actions">
                    <a href="/job-detail/?id=${jobId}" class="btn btn-primary">View Details</a>
                    <button onclick="jobFinder.removeSavedJob(${jobId})" class="btn btn-secondary">Remove</button>
                </div>
            </div>
        `}).join('');
    }

    async saveJob(jobId, buttonEl = null) {
        if (!this.currentUser) {
            this.showError('Please login to save jobs');
            return;
        }
        
        // Company users can't save jobs
        if (this.isCompanyAdmin) {
            this.showError('Company users cannot save jobs');
            return;
        }

        try {
            // Use toggle endpoint on SavedJobViewSet
            const response = await fetch(`${this.apiBaseUrl}/saved-jobs/toggle_save/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.csrfToken,
                    'Authorization': `Token ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ job_id: jobId })
            });

            if (response.ok) {
                const res = await response.json();
                
                // Update local state immediately
                if (res.status === 'saved') {
                    this.savedJobIds.add(jobId);
                    this.showSuccess('Job saved successfully');
                } else if (res.status === 'unsaved') {
                    this.savedJobIds.delete(jobId);
                    this.showSuccess('Job removed from saved');
                } else {
                    this.showSuccess(res.message || 'Updated saved job list');
                }
                
                // Update all save buttons to reflect new state
                this.updateSaveButtons();
                
                // Update the specific button that was clicked
                if (buttonEl) {
                    if (res.status === 'saved') {
                        buttonEl.textContent = 'Saved';
                    } else if (res.status === 'unsaved') {
                        buttonEl.textContent = 'Save Job';
                    }
                }
            } else {
                let msg = 'Failed to save job';
                try { const err = await response.json(); msg = err.message || msg; } catch (_) {}
                if (response.status === 401) msg = 'Please login to save jobs';
                this.showError(msg);
            }
        } catch (error) {
            console.error('Error saving job:', error);
            this.showError('An error occurred while saving the job');
        }
    }

    updateSaveButtons() {
        // Update all visible save buttons (featured, jobs list, and any other section)
        const allSaveBtns = document.querySelectorAll('.save-job-btn');
        allSaveBtns.forEach(btn => {
            const id = parseInt(btn.getAttribute('data-job-id'));
            const isSaved = this.savedJobIds.has(id);
            const currentText = btn.textContent.trim();
            
            // Only update if the text doesn't match the current state
            if (isSaved && currentText !== 'Saved') {
                btn.textContent = 'Saved';
            } else if (!isSaved && currentText !== 'Save Job') {
                btn.textContent = 'Save Job';
            }
        });
    }

    async removeSavedJob(jobId) {
        if (!this.currentUser) {
            this.showError('Please login to manage saved jobs');
            return;
        }

        try {
            // Toggle again to unsave
            const response = await fetch(`${this.apiBaseUrl}/saved-jobs/toggle_save/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.csrfToken,
                    'Authorization': `Token ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ job_id: jobId })
            });

            if (response.ok) {
                const res = await response.json();
                this.showSuccess(res.message || 'Job removed from saved jobs!');
                await this.loadSavedJobs();
            } else {
                const errorData = await response.json();
                this.showError(errorData.message || 'Failed to remove job');
            }
        } catch (error) {
            console.error('Error removing saved job:', error);
            this.showError('An error occurred while removing the job');
        }
    }
}

// Initialize the application
const jobFinder = new JobFinder();

// Global password toggle function
function togglePassword(inputId) {
    jobFinder.togglePasswordVisibility(inputId);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .status-open {
        background-color: #28a745;
        color: white;
        padding: 0.25rem 0.75rem;
        border-radius: 20px;
        font-size: 0.875rem;
    }
    
    .status-closed {
        background-color: #6c757d;
        color: white;
        padding: 0.25rem 0.75rem;
        border-radius: 20px;
        font-size: 0.875rem;
    }
    
    .status-pending {
        background-color: #ffc107;
        color: #212529;
        padding: 0.25rem 0.75rem;
        border-radius: 20px;
        font-size: 0.875rem;
    }
    
    .pagination-controls {
        display: flex;
        gap: 0.5rem;
        justify-content: center;
        margin-top: 2rem;
    }
    
    .btn-sm {
        padding: 0.5rem 1rem;
        font-size: 0.875rem;
    }
    
    .application-item,
    .saved-job-item {
        background: #f8f9fa;
        padding: 1rem;
        border-radius: 6px;
        margin-bottom: 1rem;
    }
    
    .application-item h4,
    .saved-job-item h4 {
        margin-bottom: 0.5rem;
        color: #007bff;
    }

    .job-item {
        background: #f8f9fa;
        padding: 1rem;
        border-radius: 6px;
        margin-bottom: 1rem;
    }

    .job-item h4 {
        margin-bottom: 0.5rem;
        color: #007bff;
    }

    .job-actions {
        margin-top: 1rem;
        display: flex;
        gap: 0.5rem;
    }

    .stat-card {
        background: #fff;
        padding: 1.5rem;
        border-radius: 8px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        text-align: center;
        margin: 0.5rem;
    }

    .stat-card h3 {
        font-size: 2rem;
        color: #007bff;
        margin-bottom: 0.5rem;
    }

    /* Job Detail Page Styles */
    .back-navigation {
        margin-bottom: 2rem;
        padding: 1rem 0;
        border-bottom: 1px solid #e9ecef;
    }

    .back-navigation .btn {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        text-decoration: none;
        font-weight: 500;
        color: #6c757d;
        transition: color 0.3s ease;
    }

    .back-navigation .btn:hover {
        color: #007bff;
    }

    .back-navigation .btn span {
        font-size: 1.2rem;
    }

    .job-detail-header {
        background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
        color: #2c3e50;
        padding: 2.5rem;
        border-radius: 16px;
        margin-bottom: 2rem;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
        border: 1px solid #e9ecef;
    }

    .job-detail-header h1 {
        font-size: 2.8rem;
        margin-bottom: 1rem;
        font-weight: 700;
        color: #1a202c;
        line-height: 1.2;
    }

    .job-detail-header .company-name {
        font-size: 1.4rem;
        margin-bottom: 1.5rem;
        color: #4a5568;
        font-weight: 500;
    }

    .job-detail-header .job-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
    }

    .job-detail-header .job-meta span {
        background: #ffffff;
        color: #4a5568;
        padding: 0.75rem 1.25rem;
        border-radius: 50px;
        font-size: 0.95rem;
        font-weight: 500;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
        border: 1px solid #e2e8f0;
    }

    .job-description,
    .job-requirements,
    .job-responsibilities,
    .job-benefits {
        background: #ffffff;
        padding: 2.5rem;
        border-radius: 16px;
        margin-bottom: 2rem;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
        border: 1px solid #f1f5f9;
        transition: transform 0.3s ease, box-shadow 0.3s ease;
    }

    .job-description:hover,
    .job-requirements:hover,
    .job-responsibilities:hover,
    .job-benefits:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 30px rgba(0, 0, 0, 0.08);
    }

    .job-description h3,
    .job-requirements h3,
    .job-responsibilities h3,
    .job-benefits h3 {
        color: #1a202c;
        margin-bottom: 1.5rem;
        font-size: 1.6rem;
        font-weight: 600;
        border-bottom: 3px solid #e2e8f0;
        padding-bottom: 0.75rem;
        position: relative;
    }

    .job-description h3::after,
    .job-requirements h3::after,
    .job-responsibilities h3::after,
    .job-benefits h3::after {
        content: '';
        position: absolute;
        bottom: -3px;
        left: 0;
        width: 60px;
        height: 3px;
        background: linear-gradient(90deg, #007bff, #00d4ff);
        border-radius: 2px;
    }

    .job-description p,
    .job-requirements p,
    .job-responsibilities p,
    .job-benefits p {
        color: #4a5568;
        line-height: 1.8;
        font-size: 1.05rem;
        margin-bottom: 1rem;
    }

    .job-actions {
        background: #ffffff;
        padding: 2.5rem;
        border-radius: 16px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
        border: 1px solid #f1f5f9;
        display: flex;
        gap: 1.5rem;
        justify-content: center;
        flex-wrap: wrap;
    }

    .job-actions .btn {
        min-width: 160px;
        padding: 1.25rem 2rem;
        font-size: 1.1rem;
        font-weight: 600;
        border-radius: 12px;
        transition: all 0.3s ease;
        border: none;
        cursor: pointer;
    }

    .job-actions .btn-primary {
        background: linear-gradient(135deg, #007bff, #0056b3);
        color: white;
    }

    .job-actions .btn-secondary {
        background: linear-gradient(135deg, #6c757d, #495057);
        color: white;
    }

    .job-actions .btn:hover {
        transform: translateY(-3px);
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
    }

    .error-message {
        text-align: center;
        padding: 3rem;
        background: white;
        border-radius: 12px;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        border: 1px solid #e9ecef;
    }

    .error-message h3 {
        color: #e74c3c;
        margin-bottom: 1rem;
        font-size: 1.8rem;
    }

    .error-message p {
        color: #555;
        margin-bottom: 2rem;
        font-size: 1.1rem;
    }

    /* Featured Jobs Section */
    .featured-jobs {
        padding: 4rem 0;
        background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
    }

    .featured-jobs h2 {
        text-align: center;
        margin-bottom: 3rem;
        font-size: 2.8rem;
        color: #1a202c;
        font-weight: 700;
        position: relative;
    }

    .featured-jobs h2::after {
        content: '';
        position: absolute;
        bottom: -10px;
        left: 50%;
        transform: translateX(-50%);
        width: 80px;
        height: 4px;
        background: linear-gradient(90deg, #007bff, #00d4ff);
        border-radius: 2px;
    }

    .featured-jobs .jobs-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
        gap: 2.5rem;
        margin-bottom: 3rem;
    }

    .featured-jobs .view-all {
        text-align: center;
    }

    .featured-jobs .view-all .btn {
        padding: 1.25rem 2.5rem;
        font-size: 1.2rem;
        font-weight: 600;
        border-radius: 50px;
        background: linear-gradient(135deg, #007bff, #0056b3);
        border: none;
        transition: all 0.3s ease;
        box-shadow: 0 4px 15px rgba(0, 123, 255, 0.3);
    }

    .featured-jobs .view-all .btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(0, 123, 255, 0.4);
    }

    .loading-jobs {
        text-align: center;
        padding: 3rem;
        color: #6c757d;
        font-size: 1.1rem;
    }

    .loading-jobs p {
        margin: 0;
        font-style: italic;
    }

    /* Password Input Styles */
    .password-input-wrapper {
        position: relative;
        display: flex;
        align-items: center;
    }

    .password-input-wrapper input {
        flex: 1;
        padding-right: 50px;
    }

    .password-toggle {
        position: absolute;
        right: 10px;
        top: 50%;
        transform: translateY(-50%);
        background: none;
        border: none;
        cursor: pointer;
        padding: 5px;
        font-size: 16px;
        color: #6c757d;
        transition: color 0.3s ease;
    }

    .password-toggle:hover {
        color: #007bff;
    }

    .password-toggle:focus {
        outline: none;
        color: #007bff;
    }

    /* Password Strength Indicator */
    .password-strength {
        font-size: 0.875rem;
        margin-top: 0.25rem;
        font-weight: 500;
        display: none;
    }

    /* Input Validation Styles */
    .error-input {
        border-color: #dc3545 !important;
        box-shadow: 0 0 0 0.2rem rgba(220, 53, 69, 0.25) !important;
    }

    .valid-input {
        border-color: #28a745 !important;
        box-shadow: 0 0 0 0.2rem rgba(40, 167, 69, 0.25) !important;
    }

    /* Enhanced Error Message Styles */
    .error-message {
        color: #dc3545;
        font-size: 0.875rem;
        margin-top: 0.25rem;
        display: none;
        opacity: 0;
        transition: opacity 0.3s ease;
        font-weight: 500;
    }

    .error-message.show {
        display: block;
        opacity: 1;
    }

    /* Form Group Enhancements */
    .form-group {
        margin-bottom: 1.5rem;
        position: relative;
    }

    .form-group label {
        display: block;
        margin-bottom: 0.5rem;
        font-weight: 600;
        color: #2c3e50;
    }

    .form-group input {
        width: 100%;
        padding: 0.75rem 1rem;
        border: 2px solid #e9ecef;
        border-radius: 8px;
        font-size: 1rem;
        transition: all 0.3s ease;
        background-color: #ffffff;
    }

    .form-group input:focus {
        outline: none;
        border-color: #007bff;
        box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
    }

    .form-group input:hover {
        border-color: #007bff;
    }
    
    /* Resume display styles */
    #currentResumeDisplay {
        background: #f8f9fa;
        border: 1px solid #dee2e6;
        border-radius: 8px;
        padding: 1rem;
        margin-bottom: 1rem;
    }
    
    #currentResumeDisplay p {
        margin: 0 0 0.5rem 0;
        color: #495057;
    }
    
    #currentResumeDisplay .btn {
        margin-right: 0.5rem;
        margin-bottom: 0.5rem;
    }
    
    #viewResumeBtn, #downloadResumeBtn {
        background: linear-gradient(135deg, #6c757d 0%, #495057 100%);
        color: white;
        border: none;
        padding: 0.5rem 1rem;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.3s ease;
    }
    
    #viewResumeBtn:hover, #downloadResumeBtn:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(108, 117, 125, 0.3);
    }
    
    #viewResumeBtn:disabled, #downloadResumeBtn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
        transform: none;
        box-shadow: none;
    }
`;
document.head.appendChild(style);

// Page-specific functionality
document.addEventListener('DOMContentLoaded', function() {
    const currentPage = window.location.pathname.split('/').pop();
    const fullPath = window.location.pathname;
    
    if (currentPage === 'index.html' || currentPage === '') {
        // Display featured jobs (first 3 jobs) in the featured jobs section
        const featuredJobsContainer = document.getElementById('featuredJobs');
        if (featuredJobsContainer) {
            if (jobFinder.jobs.length > 0) {
                const featuredJobs = jobFinder.jobs.slice(0, 3);
                featuredJobsContainer.innerHTML = featuredJobs.map(job => jobFinder.createJobCard(job)).join('');
                // Bind save buttons once when content is present
                featuredJobsContainer.querySelectorAll('.save-job-btn').forEach(btn => {
                    btn.addEventListener('click', (ev) => {
                        const id = parseInt(ev.currentTarget.getAttribute('data-job-id'));
                        jobFinder.saveJob(id, ev.currentTarget);
                    });
                });
                jobFinder.updateSaveButtons();
            } else {
                // Show loading state while jobs are being fetched
                featuredJobsContainer.innerHTML = `
                    <div class="loading-jobs">
                        <p>Loading featured jobs...</p>
                    </div>
                `;
                
                // Wait for jobs to load and then display them
                const checkJobs = setInterval(() => {
                    if (jobFinder.jobs.length > 0) {
                        const featuredJobs = jobFinder.jobs.slice(0, 3);
                        featuredJobsContainer.innerHTML = featuredJobs.map(job => jobFinder.createJobCard(job)).join('');
                        featuredJobsContainer.querySelectorAll('.save-job-btn').forEach(btn => {
                            btn.addEventListener('click', (ev) => {
                                const id = parseInt(ev.currentTarget.getAttribute('data-job-id'));
                                jobFinder.saveJob(id, ev.currentTarget);
                            });
                        });
                        jobFinder.updateSaveButtons();
                        clearInterval(checkJobs);
                    }
                }, 100);
            }
        }
    }
    
    if (currentPage === 'jobs.html') {
        // Check if there are search results from home page
        const searchResults = localStorage.getItem('searchResults');
        const searchQuery = localStorage.getItem('searchQuery');
        
        if (searchResults && searchQuery) {
            const results = JSON.parse(searchResults);
            const query = JSON.parse(searchQuery);
            
            // Display search results
            jobFinder.displayJobs(results);
            jobFinder.updateJobsCount(results.length);
            
            // Populate search fields with query
            const titleSearchField = document.getElementById('jobTitleSearch');
            const experienceSearchField = document.getElementById('experienceSearch');
            
            if (titleSearchField) titleSearchField.value = query.title || '';
            if (experienceSearchField) experienceSearchField.value = query.experience || '';
            
            // Clear stored search data
            localStorage.removeItem('searchResults');
            localStorage.removeItem('searchQuery');
            
            // Show search results message
            jobFinder.showSuccess(`Found ${results.length} jobs matching your search`);
        } else {
        jobFinder.displayJobs(jobFinder.jobs);
        jobFinder.updateJobsCount(jobFinder.jobs.length);
        }
    }
    
    if (currentPage === 'company-dashboard.html' || fullPath.includes('company-dashboard')) {
        jobFinder.loadCompanyDashboard();
    }
    
    if (currentPage === 'user-dashboard.html' || fullPath.includes('user-dashboard')) {
        jobFinder.loadUserDashboard();
    }
    
    // Check if we're on the job detail page (either by filename or path)
    if (currentPage === 'job-detail.html' || fullPath.includes('job-detail')) {
        const urlParams = new URLSearchParams(window.location.search);
        const jobId = urlParams.get('id');
        if (jobId) {
            console.log('Loading job detail for ID:', jobId);
            jobFinder.loadJobDetail(jobId);
        } else {
            console.error('No job ID found in URL');
        }
    }
    
    if (currentPage === 'saved-jobs.html') {
        jobFinder.loadSavedJobs();
    }
});

