import { apiRequest, setSession, showToast } from '../app.js';

export default {
  render(state) {
    return `
      <div class="auth-wrapper">
        <div class="auth-header">
          <h1>ApexBill</h1>
          <p>Create a free account to generate invoices</p>
        </div>
        <div class="card">
          <form id="register-form">
            <div class="form-group">
              <label class="form-label" for="reg-name">Full Name</label>
              <input type="text" id="reg-name" class="form-input" placeholder="John Doe" required autocomplete="name">
            </div>

            <div class="form-group">
              <label class="form-label" for="reg-email">Email Address</label>
              <input type="email" id="reg-email" class="form-input" placeholder="name@company.com" required autocomplete="email">
            </div>
            
            <div class="form-group">
              <label class="form-label" for="reg-password">Password</label>
              <input type="password" id="reg-password" class="form-input" placeholder="Minimum 6 characters" minlength="6" required autocomplete="new-password">
            </div>
            
            <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">
              <i class="fa-solid fa-user-plus"></i> Create Account
            </button>
          </form>
          
          <div style="margin-top: 1.5rem; text-align: center; font-size: 0.9rem; color: var(--text-muted);">
            Already have an account? <a href="#/login" class="link-btn">Login here</a>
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
        showToast('Registration successful! Please set up your company details.');
        window.location.hash = '#/company-setup';
      } catch (err) {
        showToast(err.message || 'Registration failed', 'error');
      }
    });
  }
};
