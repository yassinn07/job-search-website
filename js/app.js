// JobFinder - Main JavaScript Application
// Phase 3: Full Backend Integration with Django REST API

class JobFinder {
    constructor() {
        this.currentUser = null;
        this.isCompanyAdmin = false;
        this.authToken = null;
        this.jobs = [];
        this.applications = [];
        this.savedJobs = [];
        this.currentPage = 1;
        this.jobsPerPage = 10;
        
        // API endpoints
        this.API_BASE = '/api';
        this.API_ENDPOINTS = {
            users: `${this.API_BASE}/users/`,
            jobs: `${this.API_BASE}/jobs/`,
            applications: `${this.API_BASE}/applications/`,
            savedJobs: `${this.API_BASE}/saved-jobs/`,
            categories: `${this.API_BASE}/categories/`
        };
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.checkAuthentication();
        this.setupMobileMenu();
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
        }

        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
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

        // Cancel job button
        const cancelJobBtn = document.getElementById('cancelJobBtn');
        if (cancelJobBtn) {
            cancelJobBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.closeModal(document.getElementById('jobModal'));
            });
        }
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

    // API Helper Methods
    async apiRequest(endpoint, options = {}) {
        const url = endpoint.startsWith('http') ? endpoint : `${this.API_BASE}${endpoint}`;
        
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
            },
            ...options
        };

        // Add auth token if available
        if (this.authToken) {
            defaultOptions.headers['Authorization'] = `Token ${this.authToken}`;
        }

        try {
            const response = await fetch(url, defaultOptions);
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    // Authentication Methods
    checkAuthentication() {
        const token = localStorage.getItem('authToken');
        const user = localStorage.getItem('currentUser');
        
        if (token && user) {
            this.authToken = token;
            this.currentUser = JSON.parse(user);
            this.isCompanyAdmin = this.currentUser.user_type === 'company_admin';
            this.updateNavigation();
            // Try to refresh user data from backend for latest company/profile info
            this.refreshCurrentUser().finally(() => {
                this.loadUserData();
            });
        }
    }

    async refreshCurrentUser() {
        try {
            const me = await this.apiRequest('/users/me/');
            if (me) {
                this.currentUser = me;
                localStorage.setItem('currentUser', JSON.stringify(me));
                this.isCompanyAdmin = this.currentUser.user_type === 'company_admin';
            }
        } catch (err) {
            // Endpoint might not exist; ignore silently and keep local user
        }
    }

    async handleSignup(e) {
        e.preventDefault();
        
        const formData = {
            username: document.getElementById('username').value,
            email: document.getElementById('email').value,
            password: document.getElementById('password').value,
            confirmPassword: document.getElementById('confirmPassword').value,
            user_type: document.getElementById('isCompanyAdmin').checked ? 'company_admin' : 'user',
            company_name: document.getElementById('companyName').value || null
        };

        const errors = this.validateSignupForm(formData);
        
        if (Object.keys(errors).length > 0) {
            this.displayFormErrors(errors);
            return;
        }

        // Clear previous errors
        this.clearFormErrors();

        try {
            const response = await this.apiRequest('/users/register/', {
                method: 'POST',
                body: JSON.stringify({
                    username: formData.username,
                    email: formData.email,
                    password: formData.password,
                    user_type: formData.user_type,
                    company_name: formData.company_name
                })
            });

            this.showSuccess('Account created successfully! Please login.');
            
            // Redirect to login page
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
        } catch (error) {
            this.showError(error.message || 'Registration failed. Please try again.');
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

        // Clear previous errors
        this.clearFormErrors();

        try {
            const response = await this.apiRequest('/users/login/', {
                method: 'POST',
                body: JSON.stringify({
                    username: formData.username,
                    password: formData.password
                })
            });

            // Store authentication data
            this.authToken = response.token;
            this.currentUser = response.user;
            this.isCompanyAdmin = this.currentUser.user_type === 'company_admin';
            
            localStorage.setItem('authToken', this.authToken);
            localStorage.setItem('currentUser', JSON.stringify(this.currentUser));

            this.showSuccess('Login successful!');
            
            // Redirect based on user type
            setTimeout(() => {
                if (this.isCompanyAdmin) {
                    window.location.href = 'company-dashboard.html';
                } else {
                    window.location.href = 'user-dashboard.html';
                }
            }, 1500);
        } catch (error) {
            this.showError(error.message || 'Login failed. Please check your credentials.');
        }
    }

    async handleLogout(e) {
        e.preventDefault();
        
        try {
            await this.apiRequest('/users/logout/', {
                method: 'POST'
            });
        } catch (error) {
            console.error('Logout API call failed:', error);
        }
        
        // Clear local data
        localStorage.removeItem('authToken');
        localStorage.removeItem('currentUser');
        this.authToken = null;
        this.currentUser = null;
        this.isCompanyAdmin = false;
        
        this.showSuccess('Logged out successfully!');
        
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
    }

    // Job Management Methods
    async handleJobSubmit(e) {
        e.preventDefault();
        
        const formData = {
            title: document.getElementById('jobTitle').value,
            description: document.getElementById('jobDescription').value,
            requirements: document.getElementById('jobRequirements').value,
            experience_level: document.getElementById('jobExperience').value,
            status: document.getElementById('jobStatus').value,
            location: document.getElementById('jobLocation').value,
            min_salary: this.parseSalary(document.getElementById('jobSalary').value).min,
            max_salary: this.parseSalary(document.getElementById('jobSalary').value).max,
            employment_type: document.getElementById('employmentType').value,
            responsibilities: document.getElementById('jobResponsibilities').value,
            benefits: document.getElementById('jobBenefits').value,
            is_remote: document.getElementById('isRemote').value === 'true',
            application_deadline: document.getElementById('applicationDeadline').value || null
        };

        const errors = this.validateJobForm(formData);
        
        if (Object.keys(errors).length > 0) {
            this.showError('Please fill in all required fields');
            return;
        }

        try {
            const jobId = document.getElementById('jobId').value;
            
            if (jobId) {
                // Update existing job
                await this.apiRequest(`/jobs/${jobId}/`, {
                    method: 'PUT',
                    body: JSON.stringify(formData)
                });
                this.showSuccess('Job updated successfully!');
            } else {
                // Create new job
                await this.apiRequest('/jobs/', {
                    method: 'POST',
                    body: JSON.stringify(formData)
                });
                this.showSuccess('Job posted successfully!');
            }
            
            this.closeModal(document.getElementById('jobModal'));
            this.loadCompanyDashboard();
        } catch (error) {
            this.showError(error.message || 'Failed to save job. Please try again.');
        }
    }

    parseSalary(salaryString) {
        // Parse salary string like "$50,000 - $70,000" or "$50,000+"
        const numbers = salaryString.match(/\$?([\d,]+)/g);
        if (numbers && numbers.length >= 1) {
            const min = parseInt(numbers[0].replace(/[$,]/g, ''));
            const max = numbers.length > 1 ? parseInt(numbers[1].replace(/[$,]/g, '')) : null;
            return { min, max };
        }
        return { min: null, max: null };
    }

    async loadCompanyDashboard() {
        if (!this.isCompanyAdmin) return;

        try {
            // Load company statistics
            const statsResponse = await this.apiRequest('/users/company_stats/');
            this.updateCompanyDashboardStats(statsResponse);
            
            // Load company jobs
            await this.loadCompanyJobs();
        } catch (error) {
            console.error('Failed to load company dashboard:', error);
        }
    }

    async loadUserDashboard() {
        if (this.isCompanyAdmin) return;

        try {
            // Load user dashboard data
            const dashboardResponse = await this.apiRequest('/users/dashboard/');
            this.updateUserDashboardStats(dashboardResponse);
            
            // Load user applications and saved jobs
            await this.loadUserApplications();
            await this.loadUserSavedJobs();
        } catch (error) {
            console.error('Failed to load user dashboard:', error);
        }
    }

    async loadCompanyJobs() {
        try {
            let response = await this.apiRequest(`/jobs/?company=${this.currentUser.id}`);
            const companyJobs = response.results || response;
            
            const tableBody = document.getElementById('jobsTableBody');
            
            if (tableBody) {
                let jobsToRender = companyJobs;

                // If no jobs returned, try a couple of common fallbacks
                if (!Array.isArray(jobsToRender) || jobsToRender.length === 0) {
                    try {
                        response = await this.apiRequest('/jobs/?mine=1');
                        jobsToRender = response.results || response;
                    } catch (_) {}
                }
                if (!Array.isArray(jobsToRender) || jobsToRender.length === 0) {
                    try {
                        response = await this.apiRequest('/jobs/my/');
                        jobsToRender = response.results || response;
                    } catch (_) {}
                }

                if (!Array.isArray(jobsToRender) || jobsToRender.length === 0) {
                    tableBody.innerHTML = `
                        <tr>
                            <td colspan="6" class="text-center" style="text-align: center; padding: 2rem; color: #6c757d;">
                                No jobs posted yet. Click "+ Add New Job" to create your first job posting.
                            </td>
                        </tr>
                    `;
                } else {
                    tableBody.innerHTML = jobsToRender.map(job => `
                        <tr>
                            <td>${job.id}</td>
                            <td>${job.title}</td>
                            <td><span class="status-${job.status}">${job.status}</span></td>
                            <td>${job.applications_count || 0}</td>
                            <td>${new Date(job.posted_date).toLocaleDateString()}</td>
                            <td>
                                <button class="btn btn-secondary btn-sm" onclick="jobFinder.openJobModal('${job.id}')">Edit</button>
                                <button class="btn btn-secondary btn-sm" onclick="jobFinder.viewApplications('${job.id}')">View Apps</button>
                                <button class="btn btn-secondary btn-sm" onclick="jobFinder.deleteJob('${job.id}')">Delete</button>
                            </td>
                        </tr>
                    `).join('');
                }
            }
        } catch (error) {
            console.error('Failed to load company jobs:', error);
            const tableBody = document.getElementById('jobsTableBody');
            if (tableBody) {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="6" class="text-center" style="text-align: center; padding: 2rem; color: #dc3545;">
                            Error loading jobs. Please refresh the page.
                        </td>
                    </tr>
                `;
            }
        }
    }

    async loadUserApplications() {
        try {
            const response = await this.apiRequest('/applications/');
            const userApplications = response.results || response;
            
            const applicationsList = document.getElementById('applicationsList');
            
            if (applicationsList) {
                applicationsList.innerHTML = userApplications.map(app => `
                    <div class="application-item">
                        <h4>${app.job.title}</h4>
                        <p>Applied: ${new Date(app.applied_date).toLocaleDateString()}</p>
                        <p>Status: <span class="status-${app.status}">${app.status}</span></p>
                    </div>
                `).join('');
            }
        } catch (error) {
            console.error('Failed to load user applications:', error);
        }
    }

    async loadUserSavedJobs() {
        try {
            const response = await this.apiRequest('/saved-jobs/');
            const userSavedJobs = response.results || response;
            
            const savedJobsList = document.getElementById('savedJobsList');
            
            if (savedJobsList) {
                savedJobsList.innerHTML = userSavedJobs.map(savedJob => `
                    <div class="saved-job-item">
                        <h4>${savedJob.job.title}</h4>
                        <p>${savedJob.job.company.company_name || savedJob.job.company.username}</p>
                        <a href="job-detail.html?id=${savedJob.job.id}" class="btn btn-primary">View Job</a>
                    </div>
                `).join('');
            }
        } catch (error) {
            console.error('Failed to load user saved jobs:', error);
        }
    }

    updateCompanyDashboardStats(stats) {
        // Update dashboard statistics (support multiple possible field names)
        const totalJobsElement = document.getElementById('totalJobs');
        const openJobsElement = document.getElementById('openJobs');
        const totalApplicationsElement = document.getElementById('totalApplications');
        const activeListingsElement = document.getElementById('activeListings');

        const totalJobsVal = stats.total_jobs ?? stats.jobs_count ?? stats.count ?? 0;
        const openJobsVal = stats.open_jobs ?? stats.active_jobs ?? stats.active_count ?? 0;
        const totalAppsVal = stats.total_applications ?? stats.applications_count ?? 0;

        if (totalJobsElement) totalJobsElement.textContent = totalJobsVal;
        if (openJobsElement) openJobsElement.textContent = openJobsVal;
        if (totalApplicationsElement) totalApplicationsElement.textContent = totalAppsVal;
        if (activeListingsElement) activeListingsElement.textContent = openJobsVal;

        // Update company name in welcome message
        const companyNameElement = document.getElementById('companyName');
        if (companyNameElement && this.currentUser) {
            companyNameElement.textContent = this.currentUser.company_name || this.currentUser.username;
        }
    }

    updateUserDashboardStats(dashboardData) {
        document.getElementById('appliedJobs').textContent = dashboardData.applied_jobs_count || 0;
        document.getElementById('savedJobs').textContent = dashboardData.saved_jobs_count || 0;
        document.getElementById('interviews').textContent = dashboardData.interviews_count || 0;
        document.getElementById('profileViews').textContent = dashboardData.profile_views || 0;
        
        // Update user name
        const userNameElement = document.getElementById('userName');
        if (userNameElement && this.currentUser) {
            userNameElement.textContent = this.currentUser.first_name || this.currentUser.username;
        }
    }

    // Form Validation Methods
    validateSignupForm(formData) {
        const errors = {};

        // Username validation
        if (!formData.username || formData.username.length < 3) {
            errors.username = 'Username must be at least 3 characters long';
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!formData.email || !emailRegex.test(formData.email)) {
            errors.email = 'Please enter a valid email address';
        }

        // Password validation
        if (!formData.password || formData.password.length < 6) {
            errors.password = 'Password must be at least 6 characters long';
        }

        // Confirm password validation
        if (formData.password !== formData.confirmPassword) {
            errors.confirmPassword = 'Passwords do not match';
        }

        // Company name validation for company admins
        if (formData.user_type === 'company_admin' && !formData.company_name) {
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

        if (!formData.description) {
            errors.description = 'Job description is required';
        }

        if (!formData.experience_level) {
            errors.experience_level = 'Experience level is required';
        }

        return errors;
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
            }
        });
    }

    clearFormErrors() {
        const errorElements = document.querySelectorAll('.error-message');
        errorElements.forEach(element => {
            element.textContent = '';
            element.style.display = 'none';
        });
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showNotification(message, type) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        // Style the notification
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
        
        // Remove notification after 5 seconds
        setTimeout(() => {
            notification.remove();
        }, 5000);
    }

    // Job Management Methods
    async searchJobs() {
        const titleSearch = document.getElementById('jobTitleSearch')?.value || '';
        const experienceSearch = document.getElementById('experienceSearch')?.value || '';
        const statusFilter = document.getElementById('statusFilter')?.value || '';
        const experienceFilter = document.getElementById('experienceFilter')?.value || '';

        try {
            let url = '/jobs/';
            const params = new URLSearchParams();
            
            if (titleSearch) params.append('search', titleSearch);
            if (statusFilter) params.append('status', statusFilter);
            if (experienceFilter) params.append('experience_level', experienceFilter);
            
            if (params.toString()) {
                url += '?' + params.toString();
            }
            
            const response = await this.apiRequest(url);
            const jobs = response.results || response;
            
            this.displayJobs(jobs);
            this.updateJobsCount(jobs.length);
        } catch (error) {
            console.error('Failed to search jobs:', error);
            this.showError('Failed to search jobs. Please try again.');
        }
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
        
        this.createPagination(jobs.length);
    }

    createJobCard(job) {
        return `
            <div class="job-card fade-in">
                <h3 class="job-title">${job.title}</h3>
                <p class="company-name">${job.company.company_name || job.company.username}</p>
                <div class="job-meta">
                    <span>${job.salary_range || 'Salary not specified'}</span>
                    <span>${job.experience_level} level</span>
                    <span>${job.location}</span>
                    <span class="status-${job.status}">${job.status}</span>
                </div>
                <p class="job-description">${job.description.substring(0, 150)}...</p>
                <div class="job-actions">
                    <a href="job-detail.html?id=${job.id}" class="btn btn-primary">View Details</a>
                    <button class="btn btn-secondary save-job-btn" data-job-id="${job.id}">Save Job</button>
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
        
        // Previous button
        if (this.currentPage > 1) {
            paginationHTML += `<button class="btn btn-secondary" onclick="jobFinder.goToPage(${this.currentPage - 1})">Previous</button>`;
        }
        
        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            if (i === this.currentPage) {
                paginationHTML += `<button class="btn btn-primary" disabled>${i}</button>`;
            } else {
                paginationHTML += `<button class="btn btn-secondary" onclick="jobFinder.goToPage(${i})">${i}</button>`;
            }
        }
        
        // Next button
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
        const modal = document.getElementById('jobModal');
        const modalTitle = document.getElementById('modalTitle');
        const jobForm = document.getElementById('jobForm');
        
        if (jobId) {
            // Edit existing job
            this.loadJobForEdit(jobId);
            modalTitle.textContent = 'Edit Job';
        } else {
            // Add new job
            modalTitle.textContent = 'Add New Job';
            jobForm.reset();
            document.getElementById('jobId').value = '';
        }
        
        modal.style.display = 'block';
    }

    async loadJobForEdit(jobId) {
        try {
            const response = await this.apiRequest(`/jobs/${jobId}/`);
            this.populateJobForm(response);
        } catch (error) {
            console.error('Failed to load job for editing:', error);
            this.showError('Failed to load job details for editing.');
        }
    }

    openApplicationModal() {
        const modal = document.getElementById('applicationModal');
        const modalJobTitle = document.getElementById('modalJobTitle');
        
        // Get current job details from URL or page
        const urlParams = new URLSearchParams(window.location.search);
        const jobId = urlParams.get('id');
        
        if (jobId) {
            this.currentJobId = jobId;
            modal.style.display = 'block';
        }
    }

    closeModal(modal) {
        if (modal) {
            modal.style.display = 'none';
        }
    }

    populateJobForm(job) {
        document.getElementById('jobId').value = job.id;
        document.getElementById('jobTitle').value = job.title;
        document.getElementById('jobSalary').value = job.salary_range || '';
        document.getElementById('jobExperience').value = job.experience_level;
        document.getElementById('jobStatus').value = job.status;
        document.getElementById('jobLocation').value = job.location;
        document.getElementById('jobDescription').value = job.description;
        document.getElementById('jobRequirements').value = job.requirements;
        document.getElementById('jobResponsibilities').value = job.responsibilities || '';
        document.getElementById('jobBenefits').value = job.benefits || '';
        document.getElementById('employmentType').value = job.employment_type || 'full_time';
        document.getElementById('isRemote').value = job.is_remote ? 'true' : 'false';
        
        if (job.application_deadline) {
            const deadline = new Date(job.application_deadline);
            const localDateTime = new Date(deadline.getTime() - deadline.getTimezoneOffset() * 60000);
            document.getElementById('applicationDeadline').value = localDateTime.toISOString().slice(0, 16);
        }
    }

    // Dashboard Methods
    updateNavigation() {
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu && this.currentUser) {
            // Update navigation based on user type
            if (this.isCompanyAdmin) {
                this.updateNavForCompanyAdmin();
            } else {
                this.updateNavForRegularUser();
            }
        }
    }

    updateNavForCompanyAdmin() {
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu) {
            navMenu.innerHTML = `
                <li class="nav-item">
                    <a href="index.html" class="nav-link">Home</a>
                </li>
                <li class="nav-item">
                    <a href="jobs.html" class="nav-link">Jobs</a>
                </li>
                <li class="nav-item">
                    <a href="company-dashboard.html" class="nav-link">Dashboard</a>
                </li>
                <li class="nav-item">
                    <a href="#" id="logoutBtn" class="nav-link">Logout</a>
                </li>
            `;
        }
    }

    updateNavForRegularUser() {
        const navMenu = document.querySelector('.nav-menu');
        if (navMenu) {
            navMenu.innerHTML = `
                <li class="nav-item">
                    <a href="index.html" class="nav-link">Home</a>
                </li>
                <li class="nav-item">
                    <a href="jobs.html" class="nav-link">Jobs</a>
                </li>
                <li class="nav-item">
                    <a href="user-dashboard.html" class="nav-link">Dashboard</a>
                </li>
                <li class="nav-item">
                    <a href="#" id="logoutBtn" class="nav-link">Logout</a>
                </li>
            `;
        }
    }

    loadUserData() {
        if (this.currentUser) {
            // Load user-specific data
            this.updateNavigation();
            this.populateProfileForm();
            
            // Update dashboard based on current page
            const currentPage = window.location.pathname.split('/').pop();
            if (currentPage === 'company-dashboard.html') {
                this.loadCompanyDashboard();
            } else if (currentPage === 'user-dashboard.html') {
                this.loadUserDashboard();
            }
        }
    }

    // Tab switching
    switchTab(e) {
        const tabName = e.target.dataset.tab;
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.tab-content');
        
        // Remove active class from all tabs
        tabBtns.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));
        
        // Add active class to clicked tab
        e.target.classList.add('active');
        document.getElementById(tabName + '-tab').classList.add('active');
    }

    // Utility Methods
    async deleteJob(jobId) {
        if (confirm('Are you sure you want to delete this job?')) {
            try {
                await this.apiRequest(`/jobs/${jobId}/`, {
                    method: 'DELETE'
                });
                
                this.showSuccess('Job deleted successfully!');
                this.loadCompanyDashboard();
            } catch (error) {
                this.showError('Failed to delete job. Please try again.');
            }
        }
    }

    async viewApplications(jobId) {
        try {
            const response = await this.apiRequest(`/applications/by_job/?job_id=${jobId}`);
            const applications = response.results || response;
            
            const modal = document.getElementById('applicationsModal');
            const modalTitle = document.getElementById('applicationsJobTitle');
            const applicationsList = document.getElementById('applicationsList');
            
            // Get job title
            const jobResponse = await this.apiRequest(`/jobs/${jobId}/`);
            modalTitle.textContent = jobResponse.title;
            
            applicationsList.innerHTML = applications.length > 0 ? 
                applications.map(app => `
                    <div class="application-item">
                        <h4>${app.applicant.first_name} ${app.applicant.last_name}</h4>
                        <p>Email: ${app.applicant.email}</p>
                        <p>Phone: ${app.applicant.phone_number || 'N/A'}</p>
                        <p>Applied: ${new Date(app.applied_date).toLocaleDateString()}</p>
                        <p>Status: <span class="status-${app.status}">${app.status}</span></p>
                    </div>
                `).join('') : 
                '<p>No applications yet for this job.</p>';
            
            modal.style.display = 'block';
        } catch (error) {
            console.error('Failed to load applications:', error);
            this.showError('Failed to load applications. Please try again.');
        }
    }

    // Event Handlers
    async handleApplicationSubmit(e) {
        e.preventDefault();
        
        const formData = {
            cover_letter: document.getElementById('coverLetter').value,
            resume: document.getElementById('resume').files[0]
        };

        try {
            // Create FormData for file upload
            const applicationData = new FormData();
            applicationData.append('job', this.currentJobId);
            applicationData.append('cover_letter', formData.cover_letter);
            if (formData.resume) {
                applicationData.append('resume', formData.resume);
            }

            await this.apiRequest('/applications/', {
                method: 'POST',
                body: applicationData,
                headers: {} // Remove Content-Type for FormData
            });

            this.showSuccess('Application submitted successfully!');
            this.closeModal(document.getElementById('applicationModal'));
        } catch (error) {
            this.showError(error.message || 'Failed to submit application. Please try again.');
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

        try {
            await this.apiRequest('/users/contact/', {
                method: 'POST',
                body: JSON.stringify(formData)
            });

            this.showSuccess('Message sent successfully! We\'ll get back to you soon.');
            e.target.reset();
        } catch (error) {
            this.showError(error.message || 'Failed to send message. Please try again.');
        }
    }

    async handleProfileUpdate(e) {
        e.preventDefault();
        
        const formData = {
            first_name: document.getElementById('profileName').value,
            email: document.getElementById('profileEmail').value,
            phone_number: document.getElementById('profilePhone').value,
            location: document.getElementById('profileLocation').value,
            bio: document.getElementById('profileBio').value,
            linkedin_url: document.getElementById('linkedinUrl').value,
            github_url: document.getElementById('githubUrl').value,
            portfolio_url: document.getElementById('portfolioUrl').value,
            experience_years: document.getElementById('experienceYears').value ? parseInt(document.getElementById('experienceYears').value) : 0,
            skills: document.getElementById('skills').value.split(',').map(skill => skill.trim()).filter(skill => skill),
            education: document.getElementById('education').value,
            certifications: document.getElementById('certifications').value
        };

        try {
            // Handle file uploads if present
            const resumeFile = document.getElementById('profileResume').files[0];
            const profilePictureFile = document.getElementById('profilePicture').files[0];
            
            if (resumeFile || profilePictureFile) {
                // Use FormData for file uploads
                const profileData = new FormData();
                
                // Add text fields
                Object.keys(formData).forEach(key => {
                    if (key === 'skills') {
                        profileData.append(key, JSON.stringify(formData[key]));
                    } else {
                        profileData.append(key, formData[key]);
                    }
                });
                
                // Add files
                if (resumeFile) {
                    profileData.append('resume', resumeFile);
                }
                if (profilePictureFile) {
                    profileData.append('profile_picture', profilePictureFile);
                }
                
                await this.apiRequest('/users/update_profile/', {
                    method: 'PUT',
                    body: profileData,
                    headers: {} // Remove Content-Type for FormData
                });
            } else {
                // No files, use JSON
                await this.apiRequest('/users/update_profile/', {
                    method: 'PUT',
                    body: JSON.stringify(formData)
                });
            }

            this.showSuccess('Profile updated successfully!');
            
            // Update current user data
            this.currentUser = { ...this.currentUser, ...formData };
            localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
            
            // Update display
            this.updateUserDisplay();
        } catch (error) {
            this.showError(error.message || 'Failed to update profile. Please try again.');
        }
    }

    updateUserDisplay() {
        // Update user name display
        const userNameElement = document.getElementById('userName');
        if (userNameElement && this.currentUser) {
            userNameElement.textContent = this.currentUser.first_name || this.currentUser.username;
        }
        
        // Update profile form with current user data
        this.populateProfileForm();
    }

    populateProfileForm() {
        if (!this.currentUser) return;
        
        // Populate basic fields
        document.getElementById('profileName').value = this.currentUser.first_name || '';
        document.getElementById('profileEmail').value = this.currentUser.email || '';
        document.getElementById('profilePhone').value = this.currentUser.phone_number || '';
        document.getElementById('profileLocation').value = this.currentUser.location || '';
        document.getElementById('profileBio').value = this.currentUser.bio || '';
        
        // Populate profile fields if they exist
        if (this.currentUser.profile) {
            const profile = this.currentUser.profile;
            document.getElementById('linkedinUrl').value = profile.linkedin_url || '';
            document.getElementById('githubUrl').value = profile.github_url || '';
            document.getElementById('portfolioUrl').value = profile.portfolio_url || '';
            document.getElementById('experienceYears').value = profile.experience_years || '';
            document.getElementById('skills').value = Array.isArray(profile.skills) ? profile.skills.join(', ') : '';
            document.getElementById('education').value = Array.isArray(profile.education) ? profile.education.join('\n') : '';
            document.getElementById('certifications').value = Array.isArray(profile.certifications) ? profile.certifications.join('\n') : '';
        }
    }
}

// Initialize the application
const jobFinder = new JobFinder();

// Add CSS for notifications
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
        padding: 0.5rem 1rem;
        border-radius: 25px;
        font-size: 0.875rem;
        font-weight: 600;
        text-transform: capitalize;
    }
    
    .status-closed {
        background-color: #6c757d;
        color: white;
        padding: 0.5rem 1rem;
        border-radius: 25px;
        font-size: 0.875rem;
        font-weight: 600;
        text-transform: capitalize;
    }
    
    .status-pending {
        background-color: #ffc107;
        color: #212529;
        padding: 0.5rem 1rem;
        border-radius: 25px;
        font-size: 0.875rem;
        font-weight: 600;
        text-transform: capitalize;
    }
    
    .status-draft {
        background-color: #17a2b8;
        color: white;
        padding: 0.5rem 1rem;
        border-radius: 25px;
        font-size: 0.875rem;
        font-weight: 600;
        text-transform: capitalize;
    }
    
    .status-expired {
        background-color: #dc3545;
        color: white;
        padding: 0.5rem 1rem;
        border-radius: 25px;
        font-size: 0.875rem;
        font-weight: 600;
        text-transform: capitalize;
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
        margin: 0 0.25rem;
        border-radius: 6px;
        transition: all 0.3s ease;
    }
    
    .btn-sm:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 8px rgba(0,0,0,0.15);
    }
    
    .application-item,
    .saved-job-item {
        background: #f8f9fa;
        padding: 1.5rem;
        border-radius: 10px;
        margin-bottom: 1rem;
        border: 1px solid #e9ecef;
        transition: all 0.3s ease;
    }
    
    .application-item:hover,
    .saved-job-item:hover {
        background: #ffffff;
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        transform: translateY(-2px);
    }
    
    .application-item h4,
    .saved-job-item h4 {
        margin-bottom: 0.75rem;
        color: #007bff;
        font-size: 1.1rem;
    }
`;
document.head.appendChild(style);

// Page-specific functionality
document.addEventListener('DOMContentLoaded', function() {
    const currentPage = window.location.pathname.split('/').pop();
    
    // Load featured jobs on homepage
    if (currentPage === 'index.html' || currentPage === '') {
        jobFinder.loadFeaturedJobs();
    }
    
    // Load jobs on jobs page
    if (currentPage === 'jobs.html') {
        jobFinder.searchJobs();
    }
    
    // Load company dashboard
    if (currentPage === 'company-dashboard.html') {
        jobFinder.loadCompanyDashboard();
    }
    
    // Load user dashboard
    if (currentPage === 'user-dashboard.html') {
        jobFinder.loadUserDashboard();
    }
    
    // Load job detail
    if (currentPage === 'job-detail.html') {
        const urlParams = new URLSearchParams(window.location.search);
        const jobId = urlParams.get('id');
        if (jobId) {
            jobFinder.loadJobDetail(jobId);
        }
    }
});

// Add method to load featured jobs
JobFinder.prototype.loadFeaturedJobs = async function() {
    try {
        const response = await this.apiRequest('/jobs/featured/');
        const featuredJobs = response.results || response;
        this.displayJobs(featuredJobs);
    } catch (error) {
        console.error('Failed to load featured jobs:', error);
    }
};

// Add method to load job detail
JobFinder.prototype.loadJobDetail = async function(jobId) {
    try {
        const response = await this.apiRequest(`/jobs/${jobId}/`);
        // Update job detail page with response data
        this.populateJobDetailPage(response);
    } catch (error) {
        console.error('Failed to load job detail:', error);
    }
};

// Add method to populate job detail page
JobFinder.prototype.populateJobDetailPage = function(job) {
    // Update page elements with job data
    const jobTitle = document.querySelector('.job-title');
    if (jobTitle) jobTitle.textContent = job.title;
    
    const companyName = document.querySelector('.company-name');
    if (companyName) companyName.textContent = job.company.company_name || job.company.username;
    
    const jobDescription = document.querySelector('.job-description');
    if (jobDescription) jobDescription.textContent = job.description;
    
    const jobRequirements = document.querySelector('.job-requirements');
    if (jobRequirements) jobRequirements.textContent = job.requirements;
    
    const jobLocation = document.querySelector('.job-location');
    if (jobLocation) jobLocation.textContent = job.location;
    
    const jobSalary = document.querySelector('.job-salary');
    if (jobSalary) jobSalary.textContent = job.salary_range || 'Salary not specified';
    
    const jobExperience = document.querySelector('.job-experience');
    if (jobExperience) jobExperience.textContent = job.experience_level;
    
    const jobStatus = document.querySelector('.job-status');
    if (jobStatus) jobStatus.textContent = job.status;
    
    const postedDate = document.querySelector('.posted-date');
    if (postedDate) postedDate.textContent = new Date(job.posted_date).toLocaleDateString();
};
