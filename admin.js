document.addEventListener('DOMContentLoaded', function() {
      initializeTheme();
      initializeAdminPage();
  });
  
  function initializeAdminPage() {
      const jobForm = document.getElementById('job-form');
      const jobsContainer = document.getElementById('jobs-container');
      
      if (jobForm && jobsContainer) {
          loadJobs();
          
          jobForm.addEventListener('submit', function(e) {
              e.preventDefault();
              
              const newJob = {
                  id: Date.now(),
                  title: document.getElementById('job-title').value,
                  company: document.getElementById('company-name').value,
                  location: document.getElementById('job-location').value,
                  description: document.getElementById('job-description').value,
                  date: new Date().toLocaleDateString(),
                  status:'open' 
              };
              
              saveJob(newJob);
              displayJob(newJob, jobsContainer);
              triggerNewJobNotification(newJob);
              jobForm.reset();
          });
      }
      
      displayAllApplicants();
      initializePaymentPopup();
  }
  
  // Job Functions
  function saveJob(job) {
      let jobs = JSON.parse(localStorage.getItem('jobs')) || [];
      jobs.push(job);
      localStorage.setItem('jobs', JSON.stringify(jobs));
  }
  
  function loadJobs() {
      const jobsContainer = document.getElementById('jobs-container');
      if (!jobsContainer) return;
      
      let jobs = JSON.parse(localStorage.getItem('jobs')) || [];
      jobs.forEach(job => displayJob(job, jobsContainer));
  }
  
  function displayJob(job, container) {
      const jobCard = document.createElement('div');
      jobCard.className = `job-card ${job.status}`;
      
      const applications = JSON.parse(localStorage.getItem('jobApplications')) || [];
      const jobApplications = applications.filter(app => app.jobId == job.id);
      const applicantCount = jobApplications.length;
      
      jobCard.innerHTML = `
          <h3>${job.title}</h3>
          <p class="company">${job.company}</p>
          <p class="location"><i class="fas fa-map-marker-alt"></i> ${job.location}</p>
          <p class="description">${job.description}</p>
          <p class="date">Posted: ${job.date}</p>
          <div class="job-actions">
              <button class="delete-btn" data-id="${job.id}">Delete Job</button>
              ${applicantCount > 0 ? `
                  <div class="applicant-count" data-id="${job.id}">
                      ${applicantCount}
                  </div>
              ` : ''}
              ${job.status !== 'open' ? `<div class="job-status ${job.status}">${job.status}</div>` : ''}
          </div>
      `;
      
      container.appendChild(jobCard);
      
      const deleteBtn = jobCard.querySelector('.delete-btn');
      if (deleteBtn) {
          deleteBtn.addEventListener('click', function() {
              if (confirm('Are you sure you want to delete this job?')) {
                  deleteJob(job.id);
                  jobCard.remove();
              }
          });
      }
      
      const applicantCountEl = jobCard.querySelector('.applicant-count');
      if (applicantCountEl) {
          applicantCountEl.addEventListener('click', function() {
              showApplicantsList(job.id);
          });
      }
  }
  
  function deleteJob(jobId) {
      let jobs = JSON.parse(localStorage.getItem('jobs')) || [];
      jobs = jobs.filter(job => job.id != jobId);
      localStorage.setItem('jobs', JSON.stringify(jobs));
  }
  
  // Applicant Functions
  function showApplicantsList(jobId) {
      const applications = JSON.parse(localStorage.getItem('jobApplications')) || [];
      const jobApplications = applications.filter(app => app.jobId == jobId);
      const job = (JSON.parse(localStorage.getItem('jobs')) || []).find(j => j.id == jobId);
      
      const popup = document.createElement('div');
      popup.className = 'applicant-popup';
      popup.innerHTML = `
          <div class="applicant-popup-content">
              <button class="close-applicant-btn">&times;</button>
              <h2>Applicants for ${job?.title || 'this job'}</h2>
              <div class="applicant-list">
                  ${jobApplications.map(applicant => createApplicantListItem(applicant)).join('')}
              </div>
          </div>
      `;
      
      const closeBtn = popup.querySelector('.close-applicant-btn');
      if (closeBtn) {
          closeBtn.addEventListener('click', () => popup.remove());
      }
      
      document.body.appendChild(popup);
  }
  
  function createApplicantListItem(applicant) {
      return `
          <div class="applicant-item" data-id="${applicant.timestamp}">
              <div class="applicant-header">
                  <div class="applicant-avatar" style="background-color: ${applicant.avatarColor || '#333'}">
                      ${getInitials(applicant.name)}
                  </div>
                  <div class="applicant-info">
                      <div class="applicant-name">${applicant.name}</div>
                      <div class="applicant-email">${applicant.email}</div>
                  </div>
              </div>
              <div class="applicant-actions">
                  <button class="hire-btn">Hire</button>
                  <button class="deny-btn">Deny</button>
                  <button class="read-more-btn">Read More</button>
              </div>
          </div>
      `;
  }
  
  // Handle applicant actions
  document.addEventListener('click', function(e) {
      if (e.target.classList.contains('read-more-btn')) {
          const applicantItem = e.target.closest('.applicant-item');
          if (applicantItem) {
              const applicantId = applicantItem.getAttribute('data-id');
              showApplicantDetails(applicantId);
          }
      }
      
      if (e.target.classList.contains('hire-btn') || e.target.classList.contains('deny-btn')) {
          const applicantItem = e.target.closest('.applicant-item');
          if (applicantItem) {
              const popupContent = applicantItem.closest('.applicant-popup-content');
              if (popupContent) {
                  const jobTitleMatch = popupContent.querySelector('h2')?.textContent.match(/for (.+?)$/);
                  if (jobTitleMatch && jobTitleMatch[1]) {
                      const status = e.target.classList.contains('hire-btn') ? 'hired' : 'denied';
                      updateJobStatus(jobTitleMatch[1], status);
                      applicantItem.closest('.applicant-popup')?.remove();
                      refreshJobListings();
                  }
              }
          }
      }
  });
  
  function showApplicantDetails(applicantId) {
      const applications = JSON.parse(localStorage.getItem('jobApplications')) || [];
      const applicant = applications.find(app => app.timestamp == applicantId);
      
      if (!applicant) return;
      
      const popup = document.createElement('div');
      popup.className = 'applicant-details-popup';
      popup.innerHTML = `
          <div class="applicant-details-content">
              <button class="close-details-btn">&times;</button>
              <div class="applicant-header">
                  <div class="applicant-avatar" style="background-color: ${applicant.avatarColor || '#333'}">
                      ${getInitials(applicant.name)}
                  </div>
                  <div class="applicant-info">
                      <h3>${applicant.name}</h3>
                      <p>${applicant.email}</p>
                      <p>${applicant.phone || 'Not provided'}</p>
                  </div>
              </div>
              <div class="applicant-details">
                  <div class="detail-row">
                      <strong>Preferred Contact:</strong> ${applicant.contactMethod || 'Not specified'}
                  </div>
                  <div class="detail-row">
                      <strong>Found Job Via:</strong> ${applicant.foundVia || 'Unknown'} ${applicant.otherSource ? `(${applicant.otherSource})` : ''}
                  </div>
                  <div class="detail-row">
                      <strong>Meets Requirements:</strong> ${applicant.meetsRequirements ? 'Yes' : 'No'}
                  </div>
                  <div class="detail-row">
                      <strong>CV:</strong> ${applicant.cvFileName || 'Not provided'}
                  </div>
                  <div class="detail-row">
                      <strong>Certificates:</strong> ${applicant.certsFileName || 'Not provided'}
                  </div>
                  <div class="detail-row">
                      <strong>Applied:</strong> ${applicant.timestamp ? new Date(applicant.timestamp).toLocaleString() : 'Unknown date'}
                  </div>
              </div>
          </div>
      `;
      
      const closeBtn = popup.querySelector('.close-details-btn');
      if (closeBtn) {
          closeBtn.addEventListener('click', () => popup.remove());
      }
      
      document.body.appendChild(popup);
  }
  
  function updateJobStatus(jobId, status) {
      // Update in jobs array
      let jobs = JSON.parse(localStorage.getItem('jobs')) || [];
      jobs = jobs.map(job => {
          if (job.id == jobId) {
              return {...job, status};
          }
          return job;
      });
      localStorage.setItem('jobs', JSON.stringify(jobs));
      
      // Update in jobApplications (optional)
      let applications = JSON.parse(localStorage.getItem('jobApplications')) || [];
      applications = applications.map(app => {
          if (app.jobId == jobId) {
              return {...app, status};
          }
          return app;
      });
      localStorage.setItem('jobApplications', JSON.stringify(applications));
      
      // Trigger update in jobs.html
      localStorage.setItem('jobStatusUpdated', JSON.stringify({
          jobId,
          status,
          timestamp: Date.now()
      }));
  }
  
  function refreshJobListings() {
      const jobsContainer = document.getElementById('jobs-container');
      if (jobsContainer) {
          jobsContainer.innerHTML = '';
          const jobs = JSON.parse(localStorage.getItem('jobs')) || [];
          jobs.forEach(job => displayJob(job, jobsContainer));
      }
  }
  
  // Theme Management
  function applyTheme(theme) {
      document.body.className = theme;
      localStorage.setItem('theme', theme);
      
      const themeSelector = document.getElementById('theme-selector');
      if (themeSelector) themeSelector.value = theme;
  }
  
  function initializeTheme() {
      const savedTheme = localStorage.getItem('theme') || 'light';
      applyTheme(savedTheme);
  }
  
  window.changeTheme = function(theme) {
      applyTheme(theme);
  };
  
  // Helper Functions
  function getInitials(name) {
      if (!name) return '';
      return name.split(' ').map(part => part[0]).join('').toUpperCase();
  }
  
  function displayAllApplicants() {
      const container = document.getElementById('applicants-container');
      if (!container) return;
      
      const applications = JSON.parse(localStorage.getItem('jobApplications')) || [];
      if (applications.length === 0) {
          container.innerHTML = '<p>No applicants yet.</p>';
          return;
      }
      
      container.innerHTML = `
          <h3>All Applicants (${applications.length})</h3>
          <div class="applicant-list">
              ${applications.map(app => createApplicantCard(app)).join('')}
          </div>
      `;
  }
  
  function createApplicantCard(applicant) {
      const jobs = JSON.parse(localStorage.getItem('jobs')) || [];
      const job = jobs.find(j => j.id == applicant.jobId);
      return `
          <div class="applicant-card">
              <div class="applicant-avatar" style="background-color: ${applicant.avatarColor || '#333'}">
                  ${getInitials(applicant.name)}
              </div>
              <div class="applicant-info">
                  <div class="applicant-name">${applicant.name}</div>
                  <div class="applicant-email">${applicant.email}</div>
                  <div class="applicant-job">Applied for: ${job?.title || 'Unknown Position'}</div>
                  <div class="applicant-status">Status: ${applicant.status || job?.status || 'Pending'}</div>
              </div>
          </div>
      `;
  }
  
  function initializePaymentPopup() {
      const paymentPopup = document.getElementById('paymentPopup');
      const btnShowPaymentOptions = document.getElementById('btnShowPaymentOptions');
      const paymentMethods = document.querySelectorAll('.payment-method');
      const paymentForms = document.querySelectorAll('.payment-form');
      
      if (!paymentPopup || !btnShowPaymentOptions) return;
      
      btnShowPaymentOptions.addEventListener('click', () => {
          paymentPopup.style.display = 'flex';
      });
      
      const closeBtn = paymentPopup.querySelector('.close-payment-popup');
      if (closeBtn) {
          closeBtn.addEventListener('click', () => {
              paymentPopup.style.display = 'none';
          });
      }
      
      paymentPopup.addEventListener('click', (e) => {
          if (e.target === paymentPopup) {
              paymentPopup.style.display = 'none';
          }
      });
      
      // Payment Method Selection
      paymentMethods.forEach(method => {
          method.addEventListener('click', () => {
              paymentMethods.forEach(m => m.classList.remove('active'));
              paymentForms.forEach(f => f.classList.remove('active'));
              
              method.classList.add('active');
              
              const methodName = method.getAttribute('data-method');
              const form = document.getElementById(`${methodName}-form`);
              if (form) form.classList.add('active');
          });
      });
      
      // Confirm Payment Buttons
      document.querySelectorAll('.btn-confirm-payment').forEach(btn => {
          btn.addEventListener('click', function() {
              const method = this.getAttribute('data-method');
              alert(`Processing ${method} payment...`);
              
              setTimeout(() => {
                  alert('Payment successful!');
                  paymentPopup.style.display = 'none';
                  const completeBtn = document.getElementById('btnCompleteRegistration');
                  if (completeBtn) completeBtn.disabled = false;
              }, 1500);
          });
      });
      
      // Initialize first payment method as active
      if (paymentMethods.length > 0) {
          paymentMethods[0].click();
      }
  }
  
  // Profile picture upload
  const profilePicture = document.getElementById('profilePicture');
  const profilePictureInput = document.getElementById('profilePictureInput');
  
  if (profilePicture && profilePictureInput) {
      profilePicture.addEventListener('click', () => {
          profilePictureInput.click();
      });
      
      profilePictureInput.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (file) {
              const reader = new FileReader();
              reader.onload = (event) => {
                  profilePicture.innerHTML = '';
                  const img = document.createElement('img');
                  img.src = event.target.result;
                  profilePicture.appendChild(img);
              };
              reader.readAsDataURL(file);
          }
      });
  }
  
  // Form navigation
  let currentStep = 1;
  
  function nextStep(current) {
      if (current === 1 && !validateStep1()) return;
      if (current === 2 && !validateStep2()) return;
      
      const currentSection = document.getElementById(`section${currentStep}`);
      const currentStepEl = document.getElementById(`step${currentStep}`);
      
      if (currentSection) currentSection.classList.remove('active');
      if (currentStepEl) {
          currentStepEl.classList.remove('active');
          currentStepEl.classList.add('completed');
      }
      
      currentStep++;
      
      const nextSection = document.getElementById(`section${currentStep}`);
      const nextStepEl = document.getElementById(`step${currentStep}`);
      
      if (nextSection) nextSection.classList.add('active');
      if (nextStepEl) nextStepEl.classList.add('active');
  }
  
  function prevStep(current) {
      const currentSection = document.getElementById(`section${currentStep}`);
      const currentStepEl = document.getElementById(`step${currentStep}`);
      
      if (currentSection) currentSection.classList.remove('active');
      if (currentStepEl) currentStepEl.classList.remove('active');
      
      currentStep--;
      
      const prevSection = document.getElementById(`section${currentStep}`);
      const prevStepEl = document.getElementById(`step${currentStep}`);
      
      if (prevSection) prevSection.classList.add('active');
      if (prevStepEl) prevStepEl.classList.add('active');
  }
  
  function validateStep1() {
      const name = document.getElementById('adminName')?.value;
      const email = document.getElementById('adminEmail')?.value;
      const whatsapp = document.getElementById('adminWhatsApp')?.value;
      const location = document.getElementById('adminLocation')?.value;
      
      if (!name || !email || !whatsapp || !location) {
          alert('Please fill in all fields');
          return false;
      }
      
      if (!validateEmail(email)) {
          alert('Please enter a valid email address');
          return false;
      }
      
      return true;
  }
  
  function validateStep2() {
      const code = document.getElementById('verificationCode')?.value;
      
      if (!code || code.length !== 6) {
          alert('Please enter a valid 6-digit verification code');
          return false;
      }
      
      return true;
  }
  
  function validateEmail(email) {
      if (!email) return false;
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return re.test(email);
  }
  
  // Verification code handling
  const btnSendCode = document.getElementById('btnSendCode');
  if (btnSendCode) {
      btnSendCode.addEventListener('click', function() {
          const email = document.getElementById('adminEmail')?.value;
          if (!email || !validateEmail(email)) {
              alert('Please enter a valid email address first');
              return;
          }
          
          const code = Math.floor(100000 + Math.random() * 900000);
          alert(`Simulation: Verification code ${code} sent to ${email}`);
          
          setTimeout(() => {
              const verifyBtn = document.getElementById('btnVerifyCode');
              if (verifyBtn) verifyBtn.disabled = false;
          }, 2000);
      });
  }
  
  const btnVerifyCode = document.getElementById('btnVerifyCode');
  if (btnVerifyCode) {
      btnVerifyCode.addEventListener('click', function() {
          alert('Email verified successfully!');
          nextStep(2);
      });
  }
  
  // Premium payment
  const btnPayPremium = document.getElementById('btnPayPremium');
  if (btnPayPremium) {
      btnPayPremium.addEventListener('click', function() {
          alert('Redirecting to payment gateway...');
          const completeBtn = document.getElementById('btnCompleteRegistration');
          if (completeBtn) completeBtn.disabled = false;
      });
  }
  
  const skipPayment = document.getElementById('skipPayment');
  if (skipPayment) {
      skipPayment.addEventListener('click', function(e) {
          e.preventDefault();
          const completeBtn = document.getElementById('btnCompleteRegistration');
          if (completeBtn) completeBtn.disabled = false;
          alert('You can upgrade to premium anytime from your account settings');
      });
  }
  
  // Complete registration
  const btnCompleteRegistration = document.getElementById('btnCompleteRegistration');
  if (btnCompleteRegistration) {
      btnCompleteRegistration.addEventListener('click', function() {
          alert('Registration complete! Redirecting to admin dashboard...');
          window.location.href = 'login.html';
      });
  }
  
  // Notification function (placeholder)
  function triggerNewJobNotification(job) {
      console.log('New job posted:', job.title);
      // Implement actual notification logic here
  }