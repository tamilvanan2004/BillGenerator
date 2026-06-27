import { apiRequest, showToast, toggleLoader } from '../app.js';

export default {
  render(state) {
    const comp = state.company || {};
    
    return `
      <div class="card" style="max-width: 800px; margin: 0 auto;">
        <h2 class="card-title"><i class="fa-solid fa-building"></i> Company Setup & Details</h2>
        <p style="color: var(--text-muted); margin-bottom: 2rem;">
          These company details are shown at the header of your generated PDF invoices.
        </p>

        <form id="company-form">
          <div class="form-group">
            <label class="form-label">Company Logo</label>
            <div class="logo-upload-box" id="logo-dropzone">
              <i class="fa-solid fa-cloud-arrow-up" style="font-size: 2rem; color: var(--accent-primary); margin-bottom: 0.5rem;"></i>
              <p style="font-size: 0.9rem; font-weight: 500;">Click or drag image file here to upload</p>
              <p style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.25rem;">Supported formats: PNG, JPG (Max 500KB)</p>
              <input type="file" id="logo-input" accept="image/*" style="display: none;">
              <img id="logo-preview" class="logo-preview-img ${comp.logo_base64 ? '' : 'hidden'}" src="${comp.logo_base64 || ''}">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="comp-name">Company Name *</label>
              <input type="text" id="comp-name" class="form-input" value="${comp.name || ''}" placeholder="e.g. Acme Corporation" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="comp-currency">Preferred Currency</label>
              <select id="comp-currency" class="form-input">
                <option value="INR" ${comp.currency === 'INR' ? 'selected' : ''}>INR (₹)</option>
                <option value="USD" ${comp.currency === 'USD' ? 'selected' : ''}>USD ($)</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="comp-address">Address</label>
            <input type="text" id="comp-address" class="form-input" value="${comp.address || ''}" placeholder="123 Business St, Suite 100">
          </div>

          <div class="form-row-3">
            <div class="form-group">
              <label class="form-label" for="comp-city">City</label>
              <input type="text" id="comp-city" class="form-input" value="${comp.city || ''}" placeholder="Mumbai">
            </div>
            <div class="form-group">
              <label class="form-label" for="comp-state">State</label>
              <input type="text" id="comp-state" class="form-input" value="${comp.state || ''}" placeholder="Maharashtra">
            </div>
            <div class="form-group">
              <label class="form-label" for="comp-zip">Zip / PIN Code</label>
              <input type="text" id="comp-zip" class="form-input" value="${comp.zip || ''}" placeholder="400001">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="comp-phone">Phone Number</label>
              <input type="tel" id="comp-phone" class="form-input" value="${comp.phone || ''}" placeholder="+91 98765 43210">
            </div>
            <div class="form-group">
              <label class="form-label" for="comp-email">Business Email</label>
              <input type="email" id="comp-email" class="form-input" value="${comp.email || ''}" placeholder="billing@acme.com">
            </div>
          </div>



          <div style="display: flex; gap: 1rem; margin-top: 2rem;">
            <button type="submit" class="btn btn-primary">
              <i class="fa-solid fa-floppy-disk"></i> Save Profile
            </button>
            <a href="#/dashboard" class="btn btn-secondary">
              Cancel
            </a>
          </div>
        </form>
      </div>
    `;
  },
  
  async init(state) {
    const form = document.getElementById('company-form');
    const dropzone = document.getElementById('logo-dropzone');
    const logoInput = document.getElementById('logo-input');
    const logoPreview = document.getElementById('logo-preview');
    
    let logoBase64 = state.company ? state.company.logo_base64 : null;

    // Trigger input on click
    dropzone.addEventListener('click', () => logoInput.click());

    // File selection handler
    logoInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        processFile(file);
      }
    });

    // Drag and Drop handlers
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = 'var(--accent-primary)';
    });

    dropzone.addEventListener('dragleave', () => {
      dropzone.style.borderColor = 'var(--glass-border)';
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = 'var(--glass-border)';
      const file = e.dataTransfer.files[0];
      if (file) {
        processFile(file);
      }
    });

    function processFile(file) {
      if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file', 'error');
        return;
      }
      if (file.size > 512 * 1024) { // 500KB
        showToast('File is too large. Max size is 500KB', 'error');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        logoBase64 = e.target.result;
        logoPreview.src = logoBase64;
        logoPreview.classList.remove('hidden');
        showToast('Logo uploaded successfully');
      };
      reader.readAsDataURL(file);
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const companyData = {
        name: document.getElementById('comp-name').value,
        currency: document.getElementById('comp-currency').value,
        address: document.getElementById('comp-address').value,
        city: document.getElementById('comp-city').value,
        state: document.getElementById('comp-state').value,
        zip: document.getElementById('comp-zip').value,
        phone: document.getElementById('comp-phone').value,
        email: document.getElementById('comp-email').value,
        gst_number: "",
        pan_number: "",
        logo_base64: logoBase64
      };

      try {
        toggleLoader(true);
        const data = await apiRequest('/api/company', {
          method: 'POST',
          body: JSON.stringify(companyData)
        });
        
        // Refresh local cache
        state.company = companyData;
        showToast(data.message || 'Company settings saved successfully');
        window.location.hash = '#/dashboard';
      } catch (err) {
        showToast(err.message || 'Failed to save company settings', 'error');
      } finally {
        toggleLoader(false);
      }
    });
  }
};
