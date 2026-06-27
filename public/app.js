// App.js - Global Router & State Coordinator

import loginPage from './pages/login.js';
import registerPage from './pages/register.js';
import companySetupPage from './pages/companySetup.js';
import dashboardPage from './pages/dashboard.js';
import newBillPage from './pages/newBill.js';
import billPreviewPage from './pages/billPreview.js';
import { initLanguage, getLanguage, setLanguage, t } from './i18n.js';

// Init language preference
initLanguage();

// Global State
const state = {
  token: localStorage.getItem('token'),
  user: JSON.parse(localStorage.getItem('user')),
  company: null,
  activeRoute: ''
};

// On startup, validate any stored token against the server.
// If the user no longer exists in the DB (e.g. after DB migration), clear the stale session.
async function validateStoredSession() {
  if (!state.token) return;
  try {
    const res = await fetch('/api/auth/me', {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    if (res.status === 401) {
      // Stale token — clear session silently
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      state.token = null;
      state.user = null;
    }
  } catch (_) {
    // Network error — leave session as-is, server may just be starting
  }
}

// Toast Notifications Helper
export function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  // Auto remove toast
  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease reverse forwards';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Global Loading Indicator Helper
export function toggleLoader(show) {
  const loader = document.getElementById('global-loader');
  if (loader) {
    if (show) loader.classList.remove('hidden');
    else loader.classList.add('hidden');
  }
}

// API Helper
export async function apiRequest(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (state.token) {
    headers['Authorization'] = `Bearer ${state.token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers
  });

  const data = await response.json();

  if (!response.ok) {
    if (response.status === 401) {
      setSession(null, null);
      window.location.hash = '#/login';
    }
    throw new Error(data.error || 'Something went wrong');
  }

  return data;
}

// Check session
export function setSession(token, user) {
  state.token = token;
  state.user = user;
  if (token) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  } else {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    state.company = null;
  }
  updateHeader();
}

function updateHeader() {
  const header = document.getElementById('app-header');
  const userName = document.getElementById('header-user-name');
  const loggedOutLang = document.getElementById('logged-out-lang-container');
  const currentLang = getLanguage();

  // Set translation for loader text
  const loaderText = document.getElementById('loader-text');
  if (loaderText) loaderText.textContent = t('processing');

  if (state.token && state.user) {
    header.classList.remove('hidden');
    if (loggedOutLang) loggedOutLang.classList.add('hidden');
    userName.textContent = state.user.name;

    // Translate Navbar
    document.getElementById('nav-text-dashboard').textContent = t('dashboard');
    document.getElementById('nav-text-new-bill').textContent = t('createBill');
    document.getElementById('nav-text-company').textContent = t('companySetup');
    document.getElementById('logout-text').textContent = t('logout');

    const headerSelector = document.getElementById('header-lang-selector');
    if (headerSelector) headerSelector.value = currentLang;
    
    // Highlight current nav link
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${state.activeRoute}`) {
        link.classList.add('active');
      }
    });
  } else {
    header.classList.add('hidden');
    if (loggedOutLang) loggedOutLang.classList.remove('hidden');
    const loggedOutSelector = document.getElementById('logged-out-lang-selector');
    if (loggedOutSelector) loggedOutSelector.value = currentLang;
  }
}

// Route mapping
const routes = {
  '/login': { page: loginPage, authRequired: false },
  '/register': { page: registerPage, authRequired: false },
  '/company-setup': { page: companySetupPage, authRequired: true },
  '/dashboard': { page: dashboardPage, authRequired: true },
  '/new-bill': { page: newBillPage, authRequired: true },
  '/edit-bill': { page: newBillPage, authRequired: true },
  '/bill': { page: billPreviewPage, authRequired: true } // format is /bill/:id, handled dynamically
};

// Client Side Router
async function router() {
  let path = window.location.hash.slice(1) || '/dashboard';
  let paramId = null;

  // Handle dynamic parameters like /bill/123
  if (path.startsWith('/bill/')) {
    paramId = path.split('/')[2];
    path = '/bill';
  }

  // Handle dynamic parameters like /edit-bill/123
  if (path.startsWith('/edit-bill/')) {
    paramId = path.split('/')[2];
    path = '/edit-bill';
  }

  state.activeRoute = path;

  // Find routing rule
  const route = routes[path];

  if (!route) {
    window.location.hash = '#/dashboard';
    return;
  }

  // Auth guard check
  if (route.authRequired && !state.token) {
    window.location.hash = '#/login';
    return;
  }

  if (!route.authRequired && state.token) {
    window.location.hash = '#/dashboard';
    return;
  }

  // Update header display & highlight active item
  updateHeader();

  // Load and render page
  const appRoot = document.getElementById('app-root');
  toggleLoader(true);
  
  try {
    // 1. Fetch user company details if logged in and not loaded
    if (state.token && !state.company) {
      try {
        state.company = await apiRequest('/api/company');
      } catch (err) {
        state.company = null; // No company profile yet, user must build it
      }
    }

    // 2. Render HTML template
    appRoot.innerHTML = route.page.render(state, paramId);
    
    // 3. Bind dynamic Page JS logic
    await route.page.init(state, paramId);

  } catch (err) {
    console.error(err);
    showToast(err.message || 'Error loading page content', 'error');
  } finally {
    toggleLoader(false);
  }
}

// Event Listeners
window.addEventListener('hashchange', router);

// Handle language change event
window.addEventListener('languagechange', () => {
  updateHeader();
  router();
});

window.addEventListener('DOMContentLoaded', async () => {
  // Logout handler
  document.getElementById('logout-btn').addEventListener('click', () => {
    setSession(null, null);
    showToast('Logged out successfully');
    window.location.hash = '#/login';
  });

  // Language selectors event handlers
  const handleLangChange = (e) => {
    setLanguage(e.target.value);
  };

  const headerSelector = document.getElementById('header-lang-selector');
  if (headerSelector) headerSelector.addEventListener('change', handleLangChange);

  const loggedOutSelector = document.getElementById('logged-out-lang-selector');
  if (loggedOutSelector) loggedOutSelector.addEventListener('change', handleLangChange);
  
  // Validate stored session against MySQL before rendering any page.
  // This automatically clears stale tokens from old/mock DB and redirects to login.
  await validateStoredSession();

  // Init router
  router();
});
