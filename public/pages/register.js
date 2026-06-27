import { apiRequest, setSession, showToast } from '../app.js';
import { t } from '../i18n.js';

export default {
  render(state) {
    return `
      <div class="auth-wrapper">
        <div class="auth-header">
          <h1>${t('signinTitle')}</h1>
          <p>${t('registerSubtitle')}</p>
        </div>
        <div class="card">
          <form id="register-form">
            <div class="form-group">
              <label class="form-label" for="reg-name">${t('nameLabel')}</label>
              <input type="text" id="reg-name" class="form-input" placeholder="John Doe" required autocomplete="name">
            </div>

            <div class="form-group">
              <label class="form-label" for="reg-email">${t('emailLabel')}</label>
              <input type="email" id="reg-email" class="form-input" placeholder="name@company.com" required autocomplete="email">
            </div>
            
            <div class="form-group">
              <label class="form-label" for="reg-password">${t('passwordLabel')}</label>
              <input type="password" id="reg-password" class="form-input" placeholder="••••••••" minlength="6" required autocomplete="new-password">
            </div>
            
            <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">
              <i class="fa-solid fa-user-plus"></i> ${t('registerBtn')}
            </button>
          </form>
          
          <div style="margin-top: 1.5rem; text-align: center; font-size: 0.9rem; color: var(--text-muted);">
            ${t('hasAccount')} <a href="#/login" class="link-btn">${t('loginHere')}</a>
          </div>
        </div>
      </div>
    `;
  },
  
  async init(state) {
    const form = document.getElementById('register-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const name = document.getElementById('reg-name').value;
      const email = document.getElementById('reg-email').value;
      const password = document.getElementById('reg-password').value;
      
      try {
        const data = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password })
        });
        
        setSession(data.token, data.user);
        showToast(t('registerSuccess'));
        window.location.hash = '#/company-setup';
      } catch (err) {
        showToast(err.message || 'Registration failed', 'error');
      }
    });
  }
};
