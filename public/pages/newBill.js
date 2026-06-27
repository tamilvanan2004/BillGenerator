import { apiRequest, showToast, toggleLoader } from '../app.js';
import { t } from '../i18n.js';

export default {
  render(state, paramId) {
    const isEdit = !!paramId;
    const currencySymbol = state.company && state.company.currency === 'USD' ? '$' : '₹';
    const today = new Date().toISOString().split('T')[0];

    return `
      <div class="card bill-card" style="max-width: 1000px; margin: 0 auto; padding: 2.5rem;">
        <h2 class="card-title"><i class="fa-solid fa-file-invoice"></i> ${isEdit ? t('editBillTitle') : t('createBillTitle')}</h2>
        <p style="color: var(--text-muted); margin-bottom: 2rem;">${isEdit ? t('editBillSubtitle') : t('createBillSubtitle')}</p>

        <form id="bill-form">
          <!-- Dates Row -->
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="bill-date">${t('billDate')} *</label>
              <input type="date" id="bill-date" class="form-input" value="${today}" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="due-date">${t('dueDate')}</label>
              <input type="date" id="due-date" class="form-input">
            </div>
          </div>

          <!-- Customer Details Section -->
          <h3 style="font-family: var(--font-heading); font-size: 1.2rem; color: #fff; margin: 1.5rem 0 1rem 0; border-bottom: 1px solid var(--glass-border); padding-bottom: 0.5rem;">
            <i class="fa-solid fa-user"></i> ${t('customerDetails')}
          </h3>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="cust-name">${t('customerName')} *</label>
              <input type="text" id="cust-name" class="form-input" placeholder="e.g. Jane Smith" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="bill-status">${t('status')}</label>
              <select id="bill-status" class="form-input">
                <option value="unpaid" selected>${t('unpaid')}</option>
                <option value="paid">${t('paid')}</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="cust-address">${t('customerAddress')}</label>
            <input type="text" id="cust-address" class="form-input" placeholder="456 Client Lane, Building 5B">
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="cust-phone">${t('customerPhone')}</label>
              <input type="tel" id="cust-phone" class="form-input" placeholder="+91 99999 88888">
            </div>
            <div class="form-group">
              <label class="form-label" for="cust-email">${t('customerEmail')}</label>
              <input type="email" id="cust-email" class="form-input" placeholder="client@company.com">
            </div>
          </div>

          <!-- Invoice Items List -->
          <div class="items-section">
            <h3 style="font-family: var(--font-heading); font-size: 1.2rem; color: #fff; margin-bottom: 1rem;">
              <i class="fa-solid fa-list-ol"></i> ${t('billItems')}
            </h3>
            
            <div class="item-row-headers">
              <div>${t('itemDesc')} *</div>
              <div style="text-align: right;">${t('qty')} *</div>
              <div style="text-align: right;">${t('price')} *</div>
              <div style="text-align: right;">${t('amount')} (${currencySymbol})</div>
              <div></div>
            </div>

            <!-- Items container -->
            <div id="items-rows-container">
              <!-- Default item row loaded on page load -->
              <div class="item-row">
                <div>
                  <span class="mobile-label">${t('itemDesc')} *</span>
                  <input type="text" class="form-input item-desc" placeholder="Product or service description" required>
                </div>
                <div>
                  <span class="mobile-label">${t('qty')} *</span>
                  <input type="number" class="form-input item-qty" value="1" min="0.001" step="any" style="text-align: right;" required>
                </div>
                <div>
                  <span class="mobile-label">${t('price')} *</span>
                  <input type="number" class="form-input item-price" value="0.00" min="0" step="any" style="text-align: right;" required>
                </div>
                <div>
                  <span class="mobile-label">${t('amount')} (${currencySymbol})</span>
                  <input type="text" class="form-input item-amount" value="0.00" style="text-align: right; background: transparent; border: none;" readonly>
                </div>
                <div>
                  <button type="button" class="btn btn-danger btn-sm remove-row-btn" disabled>
                    <i class="fa-solid fa-trash-can"></i>
                  </button>
                </div>
              </div>
            </div>

            <button type="button" class="btn btn-secondary btn-sm" id="add-row-btn" style="margin-top: 1rem; width: 100%;">
              <i class="fa-solid fa-plus-circle"></i> ${t('addItem')}
            </button>
          </div>

          <!-- Summary and calculation section -->
          <div class="total-summary">
            <div class="summary-line">
              <span>${t('subtotal')}:</span>
              <span id="summary-subtotal">${currencySymbol} 0.00</span>
            </div>

            <div class="summary-line" style="align-items: center;">
              <span>${t('discount')} (${currencySymbol}):</span>
              <input type="number" id="discount-amount" class="form-input" value="0" min="0" step="any" style="width: 120px; text-align: right; padding: 0.25rem 0.5rem;">
            </div>

            <div class="summary-line" style="align-items: center;">
              <span>${t('advance')} (${currencySymbol}):</span>
              <input type="number" id="advance-amount" class="form-input" value="0" min="0" step="any" style="width: 120px; text-align: right; padding: 0.25rem 0.5rem;">
            </div>

            <div class="summary-line summary-line-total">
              <span>${t('finalTotal')}:</span>
              <span id="summary-total-due">${currencySymbol} 0.00</span>
            </div>
          </div>

          <div class="form-group" style="margin-top: 2rem;">
            <label class="form-label" for="bill-notes">${t('notes')}</label>
            <textarea id="bill-notes" class="form-input" rows="3" placeholder="${t('notesPlaceholder')}"></textarea>
          </div>

          <!-- Action buttons -->
          <div class="bill-form-actions" style="display: flex; gap: 1rem; margin-top: 2.5rem; border-top: 1px solid var(--glass-border); padding-top: 2rem;">
            <button type="submit" class="btn btn-primary" style="flex: 1;">
              <i class="fa-solid fa-wand-magic-sparkles"></i> ${isEdit ? t('updateBtn') : t('generateBtn')}
            </button>
            <a href="#/dashboard" class="btn btn-secondary" style="flex: 1;">
              Cancel
            </a>
          </div>
        </form>
      </div>
    `;
  },
  
  async init(state, paramId) {
    const isEdit = !!paramId;
    const form = document.getElementById('bill-form');
    const container = document.getElementById('items-rows-container');
    const addRowBtn = document.getElementById('add-row-btn');
    const currencySymbol = state.company && state.company.currency === 'USD' ? '$' : '₹';
    
    // Auto-recalculates math formulas
    function calculateTotals() {
      let subtotal = 0;
      const rows = container.querySelectorAll('.item-row');
      
      rows.forEach(row => {
        const qty = parseFloat(row.querySelector('.item-qty').value) || 0;
        const price = parseFloat(row.querySelector('.item-price').value) || 0;
        const amount = qty * price;
        
        row.querySelector('.item-amount').value = amount.toFixed(2);
        subtotal += amount;
      });

      const discount = parseFloat(document.getElementById('discount-amount').value) || 0;
      const advance = parseFloat(document.getElementById('advance-amount').value) || 0;
      
      const total = subtotal - discount - advance;

      document.getElementById('summary-subtotal').textContent = `${currencySymbol} ${subtotal.toFixed(2)}`;
      document.getElementById('summary-total-due').textContent = `${currencySymbol} ${total.toFixed(2)}`;
    }

    // Attach listener to calculate totals on keyup or input inside container
    container.addEventListener('input', calculateTotals);
    document.getElementById('discount-amount').addEventListener('input', calculateTotals);
    document.getElementById('advance-amount').addEventListener('input', calculateTotals);

    // If Edit mode, load data from API
    if (isEdit) {
      try {
        toggleLoader(true);
        const bill = await apiRequest(`/api/bills/${paramId}`);
        
        // Format dates correctly (YYYY-MM-DD)
        document.getElementById('bill-date').value = bill.bill_date.split('T')[0];
        if (bill.due_date) {
          document.getElementById('due-date').value = bill.due_date.split('T')[0];
        }
        
        document.getElementById('cust-name').value = bill.customer_name;
        document.getElementById('bill-status').value = bill.status;
        document.getElementById('cust-address').value = bill.customer_address || '';
        document.getElementById('cust-phone').value = bill.customer_phone || '';
        document.getElementById('cust-email').value = bill.customer_email || '';
        document.getElementById('discount-amount').value = bill.discount;
        document.getElementById('advance-amount').value = bill.advance;
        document.getElementById('bill-notes').value = bill.notes || '';

        // Clear default row
        container.innerHTML = '';

        // Insert bill items
        bill.items.forEach(item => {
          const row = document.createElement('div');
          row.className = 'item-row';
          row.innerHTML = `
            <div>
              <span class="mobile-label">${t('itemDesc')} *</span>
              <input type="text" class="form-input item-desc" value="${item.description}" placeholder="Product or service description" required>
            </div>
            <div>
              <span class="mobile-label">${t('qty')} *</span>
              <input type="number" class="form-input item-qty" value="${item.quantity}" min="0.001" step="any" style="text-align: right;" required>
            </div>
            <div>
              <span class="mobile-label">${t('price')} *</span>
              <input type="number" class="form-input item-price" value="${item.unit_price}" min="0" step="any" style="text-align: right;" required>
            </div>
            <div>
              <span class="mobile-label">${t('amount')} (${currencySymbol})</span>
              <input type="text" class="form-input item-amount" value="${item.amount.toFixed(2)}" style="text-align: right; background: transparent; border: none;" readonly>
            </div>
            <div>
              <button type="button" class="btn btn-danger btn-sm remove-row-btn">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          `;
          container.appendChild(row);
        });

      } catch (err) {
        showToast(err.message || 'Failed to load invoice details', 'error');
        window.location.hash = '#/dashboard';
        return;
      } finally {
        toggleLoader(false);
      }
    }

    // Dynamically insert item line row
    addRowBtn.addEventListener('click', () => {
      const row = document.createElement('div');
      row.className = 'item-row';
      row.innerHTML = `
        <div>
          <span class="mobile-label">${t('itemDesc')} *</span>
          <input type="text" class="form-input item-desc" placeholder="Product or service description" required>
        </div>
        <div>
          <span class="mobile-label">${t('qty')} *</span>
          <input type="number" class="form-input item-qty" value="1" min="0.001" step="any" style="text-align: right;" required>
        </div>
        <div>
          <span class="mobile-label">${t('price')} *</span>
          <input type="number" class="form-input item-price" value="0.00" min="0" step="any" style="text-align: right;" required>
        </div>
        <div>
          <span class="mobile-label">${t('amount')} (${currencySymbol})</span>
          <input type="text" class="form-input item-amount" value="0.00" style="text-align: right; background: transparent; border: none;" readonly>
        </div>
        <div>
          <button type="button" class="btn btn-danger btn-sm remove-row-btn">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      `;

      container.appendChild(row);
      updateRemoveRowButtonsState();
      calculateTotals();
    });

    // Remove row functionality
    container.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('.remove-row-btn');
      if (deleteBtn) {
        const row = deleteBtn.closest('.item-row');
        row.remove();
        updateRemoveRowButtonsState();
        calculateTotals();
      }
    });

    function updateRemoveRowButtonsState() {
      const rows = container.querySelectorAll('.item-row');
      const singleRow = rows.length === 1;
      rows.forEach(row => {
        row.querySelector('.remove-row-btn').disabled = singleRow;
      });
    }

    // Form submit / save bill details
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const rows = container.querySelectorAll('.item-row');
      const items = Array.from(rows).map(row => ({
        description: row.querySelector('.item-desc').value,
        quantity: parseFloat(row.querySelector('.item-qty').value),
        unit_price: parseFloat(row.querySelector('.item-price').value)
      }));

      const billData = {
        bill_date: document.getElementById('bill-date').value,
        due_date: document.getElementById('due-date').value || null,
        customer_name: document.getElementById('cust-name').value,
        customer_address: document.getElementById('cust-address').value || null,
        customer_email: document.getElementById('cust-email').value || null,
        customer_phone: document.getElementById('cust-phone').value || null,
        items,
        advance: parseFloat(document.getElementById('advance-amount').value) || 0,
        discount: parseFloat(document.getElementById('discount-amount').value) || 0,
        notes: document.getElementById('bill-notes').value || null,
        status: document.getElementById('bill-status').value
      };

      const url = isEdit ? `/api/bills/${paramId}` : '/api/bills';
      const method = isEdit ? 'PUT' : 'POST';

      try {
        toggleLoader(true);
        const response = await apiRequest(url, {
          method,
          body: JSON.stringify(billData)
        });
        
        showToast(isEdit ? t('billUpdated') : t('billCreated'));
        window.location.hash = `#/bill/${isEdit ? paramId : response.billId}`;
      } catch (err) {
        showToast(err.message || 'Failed to save invoice', 'error');
      } finally {
        toggleLoader(false);
      }
    });

    // Run first calculation
    calculateTotals();
    updateRemoveRowButtonsState();
  }
};
