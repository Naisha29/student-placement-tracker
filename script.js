/**
 * Mock API Layer - built to satisfy "JSON-based storage/API" for PBL Project
 * Uses localStorage to persist data and promises to mimic network requests.
 */
const MockAPI = {
  storageKey: 'student_applications',

  // Utility to simulate network delay
  delay: (ms = 300) => new Promise(resolve => setTimeout(resolve, ms)),

  async getAll() {
    await this.delay();
    const data = localStorage.getItem(this.storageKey);
    return data ? JSON.parse(data) : [];
  },

  async add(application) {
    await this.delay();
    const applications = await this.getAll();
    const newApp = {
      ...application,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    };
    applications.push(newApp);
    localStorage.setItem(this.storageKey, JSON.stringify(applications));
    return newApp;
  },

  async update(id, updatedData) {
    await this.delay();
    const applications = await this.getAll();
    const index = applications.findIndex(app => app.id === id);
    if (index !== -1) {
      applications[index] = { ...applications[index], ...updatedData };
      localStorage.setItem(this.storageKey, JSON.stringify(applications));
      return applications[index];
    }
    throw new Error('Application not found');
  },

  async delete(id) {
    await this.delay();
    let applications = await this.getAll();
    applications = applications.filter(app => app.id !== id);
    localStorage.setItem(this.storageKey, JSON.stringify(applications));
    return true;
  }
};


/**
 * UI State and DOM Manipulation
 */
document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const modal = document.getElementById('app-modal');
  const openModalBtn = document.getElementById('open-new-modal');
  const closeModalBtns = [document.getElementById('close-modal'), document.getElementById('cancel-modal')];
  const form = document.getElementById('app-form');
  const tbody = document.getElementById('applications-tbody');
  const emptyState = document.getElementById('empty-state');
  const filterSelect = document.getElementById('status-filter');
  
  const formFields = {
    id: document.getElementById('entry-id'),
    company: document.getElementById('company'),
    role: document.getElementById('role'),
    dateApplied: document.getElementById('date-applied'),
    status: document.getElementById('status'),
  };

  const stats = {
    total: document.getElementById('stat-total'),
    progress: document.getElementById('stat-progress'),
    offers: document.getElementById('stat-offers'),
    rejected: document.getElementById('stat-rejected'),
  };

  let globalApplications = [];

  // Set Current Date in Header
  const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('current-date').textContent = new Date().toLocaleDateString(undefined, dateOptions);

  // Initialize App
  async function init() {
    await fetchApplications();
  }

  // Fetch from Mock API
  async function fetchApplications() {
    try {
      globalApplications = await MockAPI.getAll();
      renderDashboard();
    } catch (e) {
      console.error("Error loading data", e);
    }
  }

  // Render Table & Stats
  function renderDashboard(filter = 'All') {
    let filteredApps = globalApplications;
    
    if (filter !== 'All') {
      filteredApps = globalApplications.filter(app => app.status === filter);
    }
    
    // Update Stats
    stats.total.textContent = globalApplications.length;
    stats.progress.textContent = globalApplications.filter(app => ['Applied', 'Assessment', 'Interview'].includes(app.status)).length;
    stats.offers.textContent = globalApplications.filter(app => app.status === 'Offer').length;
    stats.rejected.textContent = globalApplications.filter(app => app.status === 'Rejected').length;

    tbody.innerHTML = '';

    if (filteredApps.length === 0) {
      emptyState.classList.remove('hidden');
    } else {
      emptyState.classList.add('hidden');
      // Sort newest first
      filteredApps.sort((a,b) => new Date(b.dateApplied) - new Date(a.dateApplied));
      
      filteredApps.forEach(app => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${app.company}</strong></td>
          <td>${app.role}</td>
          <td>${new Date(app.dateApplied).toLocaleDateString()}</td>
          <td><span class="status-badge ${app.status.replace(/\s+/g, '')}">${app.status}</span></td>
          <td>
            <button class="action-btn edit" data-id="${app.id}" title="Edit"><i class='bx bx-edit-alt'></i></button>
            <button class="action-btn delete" data-id="${app.id}" title="Delete"><i class='bx bx-trash'></i></button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    }
  }

  // Filter Event
  filterSelect.addEventListener('change', (e) => {
    renderDashboard(e.target.value);
  });

  // Modal Handlers
  openModalBtn.addEventListener('click', (e) => {
    e.preventDefault();
    form.reset();
    formFields.id.value = '';
    document.getElementById('modal-title').textContent = 'Add New Application';
    
    // Default date to today
    formFields.dateApplied.valueAsDate = new Date();
    
    modal.classList.add('active');
  });

  closeModalBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      modal.classList.remove('active');
    });
  });

  // Form Submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const entryId = formFields.id.value;
    const application = {
      company: formFields.company.value,
      role: formFields.role.value,
      dateApplied: formFields.dateApplied.value,
      status: formFields.status.value
    };

    // UI feedback
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Saving...';
    submitBtn.disabled = true;

    try {
      if (entryId) {
        await MockAPI.update(entryId, application);
      } else {
        await MockAPI.add(application);
      }
      await fetchApplications();
      modal.classList.remove('active');
    } catch (err) {
      console.error(err);
      alert("An error occurred.");
    } finally {
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    }
  });

  // Event Delegation for Edit / Delete
  tbody.addEventListener('click', async (e) => {
    const btn = e.target.closest('.action-btn');
    if (!btn) return;

    const id = btn.getAttribute('data-id');

    if (btn.classList.contains('delete')) {
      if (confirm('Are you sure you want to delete this application?')) {
        await MockAPI.delete(id);
        await fetchApplications();
      }
    } 
    
    if (btn.classList.contains('edit')) {
      const app = globalApplications.find(a => a.id === id);
      if (app) {
        formFields.id.value = app.id;
        formFields.company.value = app.company;
        formFields.role.value = app.role;
        formFields.dateApplied.value = app.dateApplied;
        formFields.status.value = app.status;
        
        document.getElementById('modal-title').textContent = 'Edit Application';
        modal.classList.add('active');
      }
    }
  });

  // Boot
  init();
});
