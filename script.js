// Global variables
let currentJobApplication = null;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    try {
        initializeTheme();
        initializePage();
        checkForStatusUpdates();
        setInterval(checkForStatusUpdates, 1000);
    } catch (error) {
        console.error('Initialization error:', error);
    }
});

/**
 * Initialize page components
 */
function initializePage() {
    try {
        loadJobs();
        checkForNewJobs();
        setupEventListeners();
    } catch (error) {
        console.error('Page initialization error:', error);
    }
}

/**
 * Theme Management
 */
function applyTheme(theme) {
    try {
        const validThemes = ['light', 'dark', 'blue'];
        const selectedTheme = validThemes.includes(theme) ? theme : 'light';
        
        document.body.className = selectedTheme;
        localStorage.setItem('theme', selectedTheme);
        
        const themeSelector = document.getElementById('theme-selector');
        if (themeSelector) {
            themeSelector.value = selectedTheme;
        }
    } catch (error) {
        console.error('Theme application error:', error);
    }
}

function initializeTheme() {
    try {
        const savedTheme = localStorage.getItem('theme') || 'light';
        applyTheme(savedTheme);
    } catch (error) {
        console.error('Theme initialization error:', error);
    }
}

window.changeTheme = function(theme) {
    applyTheme(theme);
};

/**
 * Job Functions
 */
function loadJobs() {
    try {
        const jobsContainer = document.getElementById('jobs-container');
        if (!jobsContainer) return;
        
        jobsContainer.innerHTML = '';
        const jobs = JSON.parse(localStorage.getItem('jobs')) || [];
        
        jobs.forEach(job => {
            try {
                displayJob(job, jobsContainer);
            } catch (jobError) {
                console.error('Error displaying job:', jobError);
            }
        });
    } catch (error) {
        console.error('Job loading error:', error);
    }
}

function displayJob(job, container) {
    try {
        if (!job || !container) return;
        
        const jobCard = document.createElement('div');
        jobCard.className = 'job-card';
        
        const applications = JSON.parse(localStorage.getItem('jobApplications')) || [];
        const jobApplications = applications.filter(app => app.jobId === job.id);
        const applicantCount = jobApplications.length;
        
        jobCard.innerHTML = `
            <h3>${escapeHTML(job.title)}</h3>
            <p class="company">${escapeHTML(job.company)}</p>
            <p class="location"><i class="fas fa-map-marker-alt"></i> ${escapeHTML(job.location)}</p>
            <p class="description">${escapeHTML(job.description)}</p>
            <p class="date">Posted: ${escapeHTML(job.date)}</p>
            <button class="apply-btn" data-id="${job.id}">Apply Now</button>
            ${job.status ? `<div class="status-badge ${job.status}">${job.status}</div>` : ''}
            ${applicantCount > 0 ? `<div class="applicant-count">${applicantCount}</div>` : ''}
        `;
        
        container.appendChild(jobCard);
        
        const applyBtn = jobCard.querySelector('.apply-btn');
        if (applyBtn) {
            applyBtn.addEventListener('click', function() {
                if (job.status) {
                    alert(`This position has been ${job.status}. Applications are closed.`);
                } else {
                    openApplication(job);
                }
            });
        }
        
        if (window.location.pathname.includes('admin.html') && applicantCount > 0) {
            const applicantCountElement = jobCard.querySelector('.applicant-count');
            if (applicantCountElement) {
                applicantCountElement.addEventListener('click', () => showApplicants(job.id));
            }
        }
    } catch (error) {
        console.error('Job display error:', error);
    }
}

function checkForNewJobs() {
    try {
        const newJob = JSON.parse(localStorage.getItem('newJobPosted'));
        if (!newJob) return;
        
        const notification = document.getElementById('notification');
        const notificationMessage = document.getElementById('notification-message');
        
        if (notification && notificationMessage) {
            notificationMessage.textContent = `New job: ${escapeHTML(newJob.title)} at ${escapeHTML(newJob.company)}`;
            notification.classList.remove('hidden');
            
            const jobsContainer = document.getElementById('jobs-container');
            if (jobsContainer) {
                displayJob(newJob, jobsContainer);
            }
            
            localStorage.removeItem('newJobPosted');
            setTimeout(hideNotification, 5000);
        }
    } catch (error) {
        console.error('New job check error:', error);
    }
}

window.hideNotification = function() {
    const notification = document.getElementById('notification');
    if (notification) {
        notification.classList.add('hidden');
    }
};

/**
 * Application Management
 */
function openApplication(job) {
    try {
        if (!job) return;
        
        currentJobApplication = job;
        const popup = document.getElementById('application-popup');
        if (!popup) return;
        
        document.getElementById('applied-job-id').value = job.id;
        document.getElementById('applicant-name').value = '';
        document.getElementById('applicant-email').value = '';
        document.getElementById('applicant-phone').value = '';
        document.getElementById('cv-upload').value = '';
        document.getElementById('certificates').value = '';
        document.getElementById('requirements-check').checked = false;
        document.getElementById('found-via').value = '';
        document.getElementById('other-source').value = '';
        
        const otherSourceContainer = document.getElementById('other-source-container');
        if (otherSourceContainer) {
            otherSourceContainer.style.display = 'none';
        }
        
        popup.classList.remove('hidden');
    } catch (error) {
        console.error('Application open error:', error);
    }
}

function closeApplication() {
    const popup = document.getElementById('application-popup');
    if (popup) {
        popup.classList.add('hidden');
    }
}

function handleApplicationSubmit(e) {
    try {
        e.preventDefault();
        
        if (!currentJobApplication) {
            alert('No job selected for application');
            return;
        }
        
        const cvFile = document.getElementById('cv-upload').files[0];
        const certsFile = document.getElementById('certificates').files[0];
        
        if (cvFile && cvFile.size > 5 * 1024 * 1024) {
            alert('CV file size exceeds 5MB limit');
            return;
        }
        
        if (certsFile && certsFile.size > 10 * 1024 * 1024) {
            alert('Certificates file size exceeds 10MB limit');
            return;
        }
        
        const application = createApplicationObject(cvFile, certsFile);
        saveApplication(application);
        
        alert(`Application for ${currentJobApplication.title} submitted successfully!`);
        closeApplication();
        
        if (window.location.pathname.includes('admin.html')) {
            refreshJobListings();
        }
    } catch (error) {
        console.error('Application submission error:', error);
        alert('An error occurred while submitting your application. Please try again.');
    }
}

function createApplicationObject(cvFile, certsFile) {
    try {
        const name = document.getElementById('applicant-name').value;
        const colors = ['#FF5733', '#33FF57', '#3357FF', '#F333FF', '#33FFF3'];
        const colorIndex = name.length % colors.length;
        
        const contactMethodElement = document.querySelector('input[name="contact-method"]:checked');
        const contactMethod = contactMethodElement ? contactMethodElement.value : 'email';
        
        return {
            jobId: document.getElementById('applied-job-id').value,
            jobTitle: currentJobApplication.title,
            company: currentJobApplication.company,
            name: name,
            email: document.getElementById('applicant-email').value,
            phone: document.getElementById('applicant-phone').value,
            contactMethod: contactMethod,
            meetsRequirements: document.getElementById('requirements-check').checked,
            foundVia: document.getElementById('found-via').value,
            otherSource: document.getElementById('other-source').value,
            timestamp: new Date().toISOString(),
            avatarColor: colors[colorIndex],
            cvFileName: cvFile ? cvFile.name : null,
            certsFileName: certsFile ? certsFile.name : null
        };
    } catch (error) {
        console.error('Application object creation error:', error);
        throw error;
    }
}

function saveApplication(application) {
    try {
        let applications = JSON.parse(localStorage.getItem('jobApplications')) || [];
        applications.push(application);
        localStorage.setItem('jobApplications', JSON.stringify(applications));
    } catch (error) {
        console.error('Application save error:', error);
        throw error;
    }
}

function refreshJobListings() {
    try {
        const jobsContainer = document.getElementById('jobs-container');
        if (!jobsContainer) return;
        
        jobsContainer.innerHTML = '';
        const jobs = JSON.parse(localStorage.getItem('jobs')) || [];
        jobs.forEach(job => displayJob(job, jobsContainer));
    } catch (error) {
        console.error('Job listing refresh error:', error);
    }
}

/**
 * Status Management
 */
function checkForStatusUpdates() {
    try {
        const statusUpdate = JSON.parse(localStorage.getItem('jobStatusUpdated'));
        if (!statusUpdate) return;
        
        document.querySelectorAll('.job-card').forEach(card => {
            try {
                const applyBtn = card.querySelector('.apply-btn');
                if (!applyBtn) return;
                
                const jobId = applyBtn.getAttribute('data-id');
                if (jobId == statusUpdate.jobId) {
                    card.querySelector('.status-badge')?.remove();
                    
                    const statusBadge = document.createElement('div');
                    statusBadge.className = `status-badge ${statusUpdate.status}`;
                    statusBadge.textContent = statusUpdate.status;
                    card.appendChild(statusBadge);
                    
                    applyBtn.textContent = statusUpdate.status === 'hired' ? 'Position Filled' : 'Applications Closed';
                    applyBtn.style.opacity = '0.7';
                    applyBtn.style.cursor = 'not-allowed';
                }
            } catch (cardError) {
                console.error('Card update error:', cardError);
            }
        });
        
        localStorage.removeItem('jobStatusUpdated');
    } catch (error) {
        console.error('Status update check error:', error);
    }
}

/**
 * Applicants Management
 */
function showApplicants(jobId) {
    try {
        const applications = JSON.parse(localStorage.getItem('jobApplications')) || [];
        const jobApplications = applications.filter(app => app.jobId == jobId);
        const jobs = JSON.parse(localStorage.getItem('jobs')) || [];
        const job = jobs.find(j => j.id == jobId);
        
        const popup = document.createElement('div');
        popup.className = 'applicant-popup';
        popup.innerHTML = `
            <div class="applicant-popup-content">
                <button class="close-applicant-btn">&times;</button>
                <h2>Applicants for ${job ? escapeHTML(job.title) : 'this job'}</h2>
                <div class="applicant-list">
                    ${jobApplications.map(applicant => createApplicantCard(applicant)).join('')}
                </div>
            </div>
        `;
        
        const closeBtn = popup.querySelector('.close-applicant-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => popup.remove());
        }
        
        document.body.appendChild(popup);
    } catch (error) {
        console.error('Show applicants error:', error);
    }
}

function createApplicantCard(applicant) {
    try {
        return `
            <div class="applicant-card" data-id="${applicant.timestamp}">
                <div class="applicant-avatar" style="background-color: ${applicant.avatarColor}">
                    ${getInitials(applicant.name)}
                </div>
                <div class="applicant-info">
                    <div class="applicant-name">${escapeHTML(applicant.name)}</div>
                    <div class="applicant-email">${escapeHTML(applicant.email)}</div>
                </div>
                <div class="applicant-actions">
                    <button class="hire-btn">Hire</button>
                    <button class="deny-btn">Deny</button>
                    <button class="read-more-btn">Read More</button>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Applicant card creation error:', error);
        return '';
    }
}

/**
 * Helper Functions
 */
function getInitials(name) {
    try {
        if (!name) return '';
        return name.split(' ').map(part => part[0] || '').join('').toUpperCase().substring(0, 2);
    } catch (error) {
        console.error('Initials generation error:', error);
        return '';
    }
}

function setupEventListeners() {
    try {
        const applicationForm = document.getElementById('application-form');
        if (applicationForm) {
            applicationForm.addEventListener('submit', handleApplicationSubmit);
        }
        
        const foundViaSelect = document.getElementById('found-via');
        if (foundViaSelect) {
            foundViaSelect.addEventListener('change', function() {
                const otherContainer = document.getElementById('other-source-container');
                if (otherContainer) {
                    otherContainer.style.display = this.value === 'other' ? 'block' : 'none';
                    if (this.value !== 'other') {
                        const otherSourceInput = document.getElementById('other-source');
                        if (otherSourceInput) {
                            otherSourceInput.value = '';
                        }
                    }
                }
            });
        }
        
        // Event delegation for applicant actions
        document.addEventListener('click', function(e) {
            try {
                if (e.target.classList.contains('read-more-btn')) {
                    const applicantId = e.target.closest('.applicant-card')?.getAttribute('data-id');
                    if (applicantId) {
                        showApplicantDetails(applicantId);
                    }
                }
                
                if (e.target.classList.contains('hire-btn') || e.target.classList.contains('deny-btn')) {
                    const status = e.target.classList.contains('hire-btn') ? 'hired' : 'denied';
                    const popupContent = e.target.closest('.applicant-popup-content');
                    if (!popupContent) return;
                    
                    const jobTitleElement = popupContent.querySelector('h2');
                    if (!jobTitleElement) return;
                    
                    const jobTitle = jobTitleElement.textContent.replace('Applicants for ', '');
                    const jobs = JSON.parse(localStorage.getItem('jobs')) || [];
                    const job = jobs.find(j => j.title === jobTitle);
                    
                    if (job) {
                        updateJobStatus(job.id, status);
                        const popup = e.target.closest('.applicant-popup');
                        if (popup) {
                            popup.remove();
                        }
                        refreshJobListings();
                    }
                }
            } catch (eventError) {
                console.error('Event handling error:', eventError);
            }
        });
    } catch (error) {
        console.error('Event listener setup error:', error);
    }
}

function showApplicantDetails(applicantId) {
    try {
        const applications = JSON.parse(localStorage.getItem('jobApplications')) || [];
        const applicant = applications.find(app => app.timestamp == applicantId);
        
        if (!applicant) return;
        
        const popup = document.createElement('div');
        popup.className = 'applicant-details-popup';
        popup.innerHTML = `
            <div class="applicant-details-content">
                <button class="close-details-btn">&times;</button>
                <div class="applicant-header">
                    <div class="applicant-avatar" style="background-color: ${applicant.avatarColor}">
                        ${getInitials(applicant.name)}
                    </div>
                    <div class="applicant-info">
                        <h3>${escapeHTML(applicant.name)}</h3>
                        <p>${escapeHTML(applicant.email)}</p>
                        <p>${escapeHTML(applicant.phone)}</p>
                    </div>
                </div>
                <div class="applicant-details">
                    <div class="detail-row">
                        <strong>Preferred Contact:</strong> ${escapeHTML(applicant.contactMethod)}
                    </div>
                    <div class="detail-row">
                        <strong>Found Job Via:</strong> ${escapeHTML(applicant.foundVia)} ${applicant.otherSource ? `(${escapeHTML(applicant.otherSource)})` : ''}
                    </div>
                    <div class="detail-row">
                        <strong>Meets Requirements:</strong> ${applicant.meetsRequirements ? 'Yes' : 'No'}
                    </div>
                    <div class="detail-row">
                        <strong>CV:</strong> ${applicant.cvFileName ? escapeHTML(applicant.cvFileName) : 'Not provided'}
                    </div>
                    <div class="detail-row">
                        <strong>Certificates:</strong> ${applicant.certsFileName ? escapeHTML(applicant.certsFileName) : 'Not provided'}
                    </div>
                    <div class="detail-row">
                        <strong>Applied:</strong> ${new Date(applicant.timestamp).toLocaleString()}
                    </div>
                </div>
            </div>
        `;
        
        const closeBtn = popup.querySelector('.close-details-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => popup.remove());
        }
        
        document.body.appendChild(popup);
    } catch (error) {
        console.error('Applicant details error:', error);
    }
}

function updateJobStatus(jobId, status) {
    try {
        let jobs = JSON.parse(localStorage.getItem('jobs')) || [];
        jobs = jobs.map(job => {
            if (job.id == jobId) {
                return {...job, status};
            }
            return job;
        });
        localStorage.setItem('jobs', JSON.stringify(jobs));
        localStorage.setItem('jobStatusUpdated', JSON.stringify({ jobId, status }));
    } catch (error) {
        console.error('Job status update error:', error);
    }
}

function escapeHTML(str) {
    if (!str) return '';
    return str.toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
} 
/*
// In displayJob() function:
const closedStatuses = ['hired', 'denied', 'closed'];
if (closedStatuses.includes(job.status?.toLowerCase())) {
    alert(`This position has been ${job.status}. Applications are closed.`);
} else {
    openApplication(job);
}
/*function loadJobs() {
      let jobs = JSON.parse(localStorage.getItem('jobs')) || [];
      // Ensure all jobs have proper status
      jobs = jobs.map(job => ({
          ...job,
          status: job.status || "" // Default to empty if undefined
      }));
      localStorage.setItem('jobs', JSON.stringify(jobs));
      // ... display jobs ...
  }*/