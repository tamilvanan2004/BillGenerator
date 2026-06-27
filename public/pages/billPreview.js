import { apiRequest, showToast, toggleLoader } from '../app.js';
import { t } from '../i18n.js';

export default {
  render(state, paramId) {
    return `
      <div id="bill-preview-content">
        <div style="display: flex; gap: 1rem; margin-bottom: 2rem; align-items: center;">
          <a href="#/dashboard" class="btn btn-secondary btn-sm">
            <i class="fa-solid fa-arrow-left"></i> ${t('dashboard')}
          </a>
          <h2 style="font-family: var(--font-heading); font-size: 1.8rem; font-weight: 700; color: #fff; margin-left: auto;">
            ${t('billPreviewTitle')}
          </h2>
        </div>

        <div class="preview-layout">
          <!-- Realistic Invoice Paper Mockup -->
          <div class="invoice-preview-paper" id="paper-element">
            <div style="text-align: center; padding: 2rem; color: #6b7280;">
              <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 2rem; margin-bottom: 0.5rem; display: block; color: var(--accent-primary);"></i>
              Rendering preview details...
            </div>
          </div>

          <!-- Actions Sidebar Panel -->
          <div class="sidebar-panel">
            <div class="card" style="padding: 1.5rem; position: sticky; top: 100px;">
              <h4 style="font-family: var(--font-heading); margin-bottom: 1rem; color: #fff; font-size: 1.1rem; border-bottom: 1px solid var(--glass-border); padding-bottom: 0.5rem;">
                ${t('actions')}
              </h4>
              
              <div style="display: flex; flex-direction: column; gap: 1rem;">
                <button class="btn btn-primary" id="download-pdf-sidebar-btn" style="width: 100%;">
                  <i class="fa-solid fa-file-arrow-down"></i> ${t('downloadPdf')}
                </button>
                
                <button class="btn btn-outline" id="print-invoice-btn" style="width: 100%;">
                  <i class="fa-solid fa-print"></i> Print Invoice
                </button>

                <a href="#/edit-bill/${paramId}" class="btn btn-secondary" style="width: 100%; text-align: center; display: inline-flex; justify-content: center; align-items: center; gap: 0.5rem;">
                  <i class="fa-solid fa-pen-to-square"></i> ${t('editBillTitle') || 'Edit Invoice'}
                </a>
                
                <div style="border-top: 1px solid var(--glass-border); margin: 0.5rem 0; padding-top: 1rem;">
                  <span style="font-size: 0.85rem; color: var(--text-muted); display: block; margin-bottom: 0.5rem;">${t('status')}:</span>
                  <div style="display: flex; flex-direction: column; gap: 0.5rem; align-items: stretch;">
                    <span id="preview-status-badge" class="badge" style="text-align: center; justify-content: center;">UNKNOWN</span>
                    <button id="mark-paid-sidebar-btn" class="btn btn-success btn-sm hidden" style="width: 100%;">
                      <i class="fa-solid fa-circle-check"></i> ${t('markPaid')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },
  
  async init(state, paramId) {
    const self = this;
    if (!paramId) {
      showToast('No bill ID provided', 'error');
      window.location.hash = '#/dashboard';
      return;
    }

    const paper = document.getElementById('paper-element');
    const statusBadge = document.getElementById('preview-status-badge');
    const markPaidBtn = document.getElementById('mark-paid-sidebar-btn');
    const currencySymbol = state.company && state.company.currency === 'USD' ? '$' : '₹';
    let bill = null;

    try {
      toggleLoader(true);
      // Fetch bill details
      bill = await apiRequest(`/api/bills/${paramId}`);
      
      // Update Status Badge on sidebar
      statusBadge.textContent = t(bill.status).toUpperCase();
      statusBadge.className = `badge ${bill.status === 'paid' ? 'badge-paid' : 'badge-unpaid'}`;

      if (bill.status === 'unpaid') {
        markPaidBtn.classList.remove('hidden');
        // Clear previous listeners by replacing the element
        const newMarkPaidBtn = markPaidBtn.cloneNode(true);
        markPaidBtn.parentNode.replaceChild(newMarkPaidBtn, markPaidBtn);
        newMarkPaidBtn.classList.remove('hidden');
        newMarkPaidBtn.addEventListener('click', async () => {
          try {
            toggleLoader(true);
            await apiRequest(`/api/bills/${paramId}/status`, {
              method: 'PATCH',
              body: JSON.stringify({ status: 'paid' })
            });
            showToast(t('billUpdated'));
            // Refresh preview
            self.init(state, paramId);
          } catch (err) {
            showToast(err.message || 'Failed to update status', 'error');
          } finally {
            toggleLoader(false);
          }
        });
      } else {
        markPaidBtn.classList.add('hidden');
      }

      // Build HTML template structure for paper representation
      const comp = state.company || {};
      
      let logoHtml = '';
      if (comp.logo_base64) {
        logoHtml = `<img src="${comp.logo_base64}" class="paper-logo" alt="Logo">`;
      }

      let companyDetailsHtml = '';
      if (comp.name) {
        const addr = [comp.address, comp.city, comp.state, comp.zip, comp.country].filter(Boolean).join(', ');
        companyDetailsHtml = `
          <h2>${comp.name}</h2>
          ${addr ? `<p>${addr}</p>` : ''}
          ${comp.phone || comp.email ? `<p>${comp.phone ? `Phone: ${comp.phone}` : ''} ${comp.email ? ` | Email: ${comp.email}` : ''}</p>` : ''}
        `;
      } else {
        companyDetailsHtml = `
          <h2>Company Profile Incomplete</h2>
          <p>Please update your <a href="#/company-setup" class="link-btn">company settings</a> to display your brand headers here.</p>
        `;
      }

      const clientAddressHtml = [bill.customer_address, bill.customer_phone, bill.customer_email]
        .filter(Boolean)
        .map(line => `<p>${line}</p>`)
        .join('');

      const itemsHtml = bill.items.map((item, index) => `
        <tr>
          <td style="width: 40px;">${index + 1}</td>
          <td>${item.description}</td>
          <td style="text-align: right; width: 60px;">${item.quantity}</td>
          <td style="text-align: right; width: 100px;">${currencySymbol} ${item.unit_price.toFixed(2)}</td>
          <td style="text-align: right; width: 120px; font-weight: 600;">${currencySymbol} ${item.amount.toFixed(2)}</td>
        </tr>
      `).join('');

      paper.innerHTML = `
        <div class="paper-header">
          <div class="paper-logo-name">
            ${logoHtml}
            <div class="paper-company-details">
              ${companyDetailsHtml}
            </div>
          </div>
          <div class="paper-invoice-title">
            <h1>${t('invoiceNo')}</h1>
            <p style="font-weight: 600; color: #111827;">No: ${bill.bill_number}</p>
            <p>${t('date')}: ${new Date(bill.bill_date).toLocaleDateString()}</p>
            ${bill.due_date ? `<p>${t('dueDate')}: ${new Date(bill.due_date).toLocaleDateString()}</p>` : ''}
          </div>
        </div>

        <div class="paper-bill-to">
          <h3>${t('billTo')}</h3>
          <h4>${bill.customer_name}</h4>
          ${clientAddressHtml}
        </div>

        <table class="paper-table">
          <thead>
            <tr>
              <th style="text-align: left;">#</th>
              <th style="text-align: left;">${t('itemDesc')}</th>
              <th style="text-align: right;">${t('qty')}</th>
              <th style="text-align: right;">${t('price')}</th>
              <th style="text-align: right;">${t('amount')}</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <div class="paper-totals">
          <div class="paper-total-line">
            <span>${t('subtotal')}:</span>
            <span>${currencySymbol} ${bill.subtotal.toFixed(2)}</span>
          </div>
          ${bill.advance > 0 ? `
            <div class="paper-total-line">
              <span>${t('advance')}:</span>
              <span>-${currencySymbol} ${bill.advance.toFixed(2)}</span>
            </div>
          ` : ''}
          ${bill.discount > 0 ? `
            <div class="paper-total-line">
              <span>${t('discount')}:</span>
              <span>-${currencySymbol} ${bill.discount.toFixed(2)}</span>
            </div>
          ` : ''}
          <div class="paper-total-line paper-total-line-final">
            <span>${t('finalTotal')}:</span>
            <span>${currencySymbol} ${bill.total.toFixed(2)}</span>
          </div>
        </div>

        ${bill.notes ? `
          <div class="paper-notes">
            <h4>${t('notes')}</h4>
            <p>${bill.notes}</p>
          </div>
        ` : ''}
      `;

      // Set up download handler
      document.getElementById('download-pdf-sidebar-btn').addEventListener('click', async () => {
        try {
          toggleLoader(true);
          const response = await fetch(`/api/bills/${paramId}/pdf`, {
            headers: { 'Authorization': `Bearer ${state.token}` }
          });

          if (!response.ok) throw new Error('Failed to generate PDF');

          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `Invoice_${bill.bill_number}.pdf`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.URL.revokeObjectURL(url);
          showToast('Invoice PDF downloaded successfully');
        } catch (err) {
          showToast(err.message || 'Failed to download PDF', 'error');
        } finally {
          toggleLoader(false);
        }
      });

      // Set up simple print handler
      document.getElementById('print-invoice-btn').addEventListener('click', () => {
        const printContent = paper.innerHTML;
        const printWindow = window.open('', '_blank', 'width=800,height=600');
        printWindow.document.write(`
          <html>
            <head>
              <title>Invoice - ${bill.bill_number}</title>
              <style>
                body { font-family: 'Inter', sans-serif; padding: 40px; color: #374151; }
                .paper-header { display: flex; justify-content: space-between; margin-bottom: 30px; border-bottom: 2px solid #f3f4f6; padding-bottom: 20px; }
                .paper-logo-name { display: flex; gap: 15px; align-items: center; }
                .paper-logo { max-width: 80px; max-height: 60px; object-fit: contain; }
                .paper-company-details h2 { margin: 0; font-size: 20px; color: #111827; }
                .paper-company-details p { margin: 3px 0 0 0; font-size: 12px; color: #6b7280; }
                .paper-invoice-title { text-align: right; }
                .paper-invoice-title h1 { margin: 0; font-size: 24px; color: #111827; }
                .paper-invoice-title p { margin: 3px 0 0 0; font-size: 12px; color: #6b7280; }
                .paper-bill-to { margin-bottom: 30px; }
                .paper-bill-to h3 { font-size: 12px; text-transform: uppercase; color: #6366f1; margin: 0 0 8px 0; }
                .paper-bill-to h4 { margin: 0 0 4px 0; font-size: 14px; color: #111827; }
                .paper-bill-to p { margin: 2px 0; font-size: 12px; color: #6b7280; }
                .paper-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                .paper-table th { background: #f9fafb; padding: 8px 12px; font-size: 11px; color: #4b5563; text-transform: uppercase; border-bottom: 1px solid #e5e7eb; text-align: left; }
                .paper-table td { padding: 10px 12px; font-size: 12px; color: #374151; border-bottom: 1px solid #f3f4f6; }
                .paper-totals { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; margin-bottom: 30px; }
                .paper-total-line { display: flex; justify-content: space-between; width: 250px; font-size: 12px; }
                .paper-total-line-final { font-size: 16px; font-weight: 700; color: #111827; border-top: 1px solid #e5e7eb; padding-top: 8px; }
                .paper-notes { border-top: 1px solid #f3f4f6; padding-top: 15px; }
                .paper-notes h4 { margin: 0 0 5px 0; font-size: 12px; color: #4b5563; }
                .paper-notes p { margin: 0; font-size: 11px; color: #6b7280; }
              </style>
            </head>
            <body>
              ${printContent}
              <script>
                window.onload = function() {
                  window.print();
                  window.close();
                };
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      });

    } catch (err) {
      showToast(err.message || 'Failed to load invoice preview', 'error');
      window.location.hash = '#/dashboard';
    } finally {
      toggleLoader(false);
    }
  }
};
