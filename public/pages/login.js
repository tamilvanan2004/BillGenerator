import { apiRequest, setSession, showToast } from '../app.js';

export default {
  render(state) {
    return `
      <div class="auth-wrapper">
        <div class="auth-header">
          <h1>ApexBill</h1>
          <p>Sign in to manage and generate invoices</p>
        </div>
        <div class="card">
          <form id="login-form">
            <div class="form-group">
              <label class="form-label" for="login-email">Email Address</label>
              <input type="email" id="login-email" class="form-input" placeholder="name@company.com" required autocomplete="email">
            </div>
            
            <div class="form-group">
              <label class="form-label" for="login-password">Password</label>
              <input type="password" id="login-password" class="form-input" placeholder="••••••••" required autocomplete="current-password">
            </div>
            
            <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">
              <i class="fa-solid fa-right-to-bracket"></i> Sign In
            </button>
          </form>
          
          <div style="margin-top: 1.5rem; text-align: center; font-size: 0.9rem; color: var(--text-muted);">
            Don't have an account? <a href="#/register" class="link-btn">Register here</a>
          </div>
        </div>
      </div>
    `;
  },
  
  async init(state) {
    const form = document.getElementById('login-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      
      try {
        const data = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        
        setSession(data.token, data.user);
        showToast('Welcome back, ' + data.user.name + '!');
        window.location.hash = '#/dashboard';
      } catch (err) {
        showToast(err.message || 'Login failed', 'error');
      }
    });
  }
};
