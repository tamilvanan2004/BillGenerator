import { apiRequest, showToast, toggleLoader } from '../app.js';
import { t } from '../i18n.js';

let revenueChartInstance = null;
let statusChartInstance = null;

export default {
  render(state) {
    const hasCompany = !!state.company;
    
    return `
      <div class="dashboard-container">
        <!-- Welcoming details and notification banner -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; flex-wrap: wrap; gap: 1rem;">
          <div>
            <h1 style="font-family: var(--font-heading); font-size: 2.2rem; font-weight: 700; color: #fff;">
              ${t('loginSuccess')}, ${state.user.name}
            </h1>
            <p style="color: var(--text-muted); margin-top: 0.25rem;">${t('financialOverview')}</p>
          </div>
          <a href="#/new-bill" class="btn btn-primary">
            <i class="fa-solid fa-plus"></i> ${t('createBill')}
          </a>
        </div>

        ${!hasCompany ? `
          <div class="card" style="border-left: 4px solid var(--warning); padding: 1.5rem 2rem; margin-bottom: 2rem; background: rgba(245, 158, 11, 0.05);">
            <div style="display: flex; align-items: center; gap: 1rem;">
              <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.5rem; color: var(--warning);"></i>
              <div>
                <h4 style="font-weight: 600; color: #fff;">Company Profile Incomplete</h4>
                <p style="font-size: 0.9rem; color: var(--text-muted); margin-top: 0.25rem;">
                  Please set up your company details so they can be shown in generated invoice PDFs. 
                  <a href="#/company-setup" class="link-btn" style="margin-left: 0.5rem;">${t('companySetup')} →</a>
                </p>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- Interactive Search & Filtering Card -->
        <div class="card" style="padding: 1.5rem; margin-bottom: 2rem;">
          <div class="filters-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; align-items: end;">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 0.8rem; font-weight: 600; text-transform: uppercase; color: var(--text-muted);">${t('customer')}</label>
              <input type="text" id="search-input" class="form-input" placeholder="Invoice # or customer...">
            </div>
            
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 0.8rem; font-weight: 600; text-transform: uppercase; color: var(--text-muted);">Quick Range</label>
              <select id="quick-filter-select" class="form-input">
                <option value="all" selected>All Time</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="year">This Year</option>
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 0.8rem; font-weight: 600; text-transform: uppercase; color: var(--text-muted);">${t('billDate')}</label>
              <input type="date" id="from-date-input" class="form-input">
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-size: 0.8rem; font-weight: 600; text-transform: uppercase; color: var(--text-muted);">${t('dueDate')}</label>
              <input type="date" id="to-date-input" class="form-input">
            </div>

            <div style="display: flex; gap: 0.5rem;">
              <button id="clear-filters-btn" class="btn btn-secondary btn-sm" style="width: 100%; height: 42px;">
                <i class="fa-solid fa-filter-circle-xmark"></i> Clear
              </button>
            </div>
          </div>
        </div>

        <!-- Stats Counter Overview Cards -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon"><i class="fa-solid fa-file-invoice"></i></div>
            <div class="stat-info">
              <span class="stat-value" id="stats-total-bills">0</span>
              <span class="stat-label">${t('activeBills')}</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon"><i class="fa-solid fa-wallet"></i></div>
            <div class="stat-info">
              <span class="stat-value" id="stats-revenue">₹ 0.00</span>
              <span class="stat-label">${t('totalPaid')}</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon"><i class="fa-solid fa-clock-rotate-left"></i></div>
            <div class="stat-info">
              <span class="stat-value" id="stats-unpaid">0</span>
              <span class="stat-label">${t('pendingAmount')}</span>
            </div>
          </div>
        </div>

        <!-- Charts Visualizations Layout Grid -->
        <div class="charts-grid" style="display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem; margin-bottom: 2rem;">
          <div class="card" style="padding: 1.5rem; display: flex; flex-direction: column; min-height: 320px;">
            <h4 class="card-title" style="font-size: 1.1rem; margin-bottom: 1rem;"><i class="fa-solid fa-chart-line"></i> ${t('totalInvoiced')}</h4>
            <div style="position: relative; flex: 1; height: 100%;">
              <canvas id="revenue-chart"></canvas>
            </div>
          </div>
          <div class="card" style="padding: 1.5rem; display: flex; flex-direction: column; min-height: 320px;">
            <h4 class="card-title" style="font-size: 1.1rem; margin-bottom: 1rem;"><i class="fa-solid fa-chart-pie"></i> ${t('status')}</h4>
            <div style="position: relative; flex: 1; height: 100%; display: flex; align-items: center; justify-content: center;">
              <canvas id="status-chart"></canvas>
            </div>
          </div>
        </div>

        <!-- Invoices List Table Section -->
        <div class="card" style="padding: 2rem;">
          <h3 class="card-title" style="margin-bottom: 1rem;"><i class="fa-solid fa-list"></i> ${t('activeBills')}</h3>
          <div class="table-wrapper">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>${t('billNo')}</th>
                  <th>${t('date')}</th>
                  <th>${t('customer')}</th>
                  <th>${t('total')}</th>
                  <th>${t('status')}</th>
                  <th style="text-align: right;">${t('actions')}</th>
                </tr>
              </thead>
              <tbody id="invoices-table-body">
                <tr>
                  <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                    <i class="fa-solid fa-circle-notch fa-spin" style="margin-right: 0.5rem;"></i> Loading...
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },
  
  async init(state) {
    const tableBody = document.getElementById('invoices-table-body');
    const currencySymbol = state.company && state.company.currency === 'USD' ? '$' : '₹';
    
    // Select filter UI elements
    const searchInput = document.getElementById('search-input');
    const quickFilterSelect = document.getElementById('quick-filter-select');
    const fromDateInput = document.getElementById('from-date-input');
    const toDateInput = document.getElementById('to-date-input');
    const clearFiltersBtn = document.getElementById('clear-filters-btn');

    let allBills = [];

    try {
      // 1. Fetch bills list from API
      allBills = await apiRequest('/api/bills');
      
      // 2. Initial render
      applyFiltersAndRender();

      // 3. Attach filter event listeners
      searchInput.addEventListener('input', applyFiltersAndRender);
      fromDateInput.addEventListener('change', applyFiltersAndRender);
      toDateInput.addEventListener('change', applyFiltersAndRender);

      // Quick filter range select interactions
      quickFilterSelect.addEventListener('change', () => {
        const range = quickFilterSelect.value;
        const todayStr = new Date().toISOString().split('T')[0];

        if (range === 'all') {
          fromDateInput.value = '';
          toDateInput.value = '';
        } else {
          const today = new Date();
          let fromDate = new Date();

          if (range === 'week') {
            fromDate.setDate(today.getDate() - 7);
          } else if (range === 'month') {
            fromDate.setMonth(today.getMonth() - 1);
          } else if (range === 'year') {
            fromDate.setFullYear(today.getFullYear() - 1);
          }

          fromDateInput.value = fromDate.toISOString().split('T')[0];
          toDateInput.value = todayStr;
        }

        applyFiltersAndRender();
      });

      // Clear button trigger
      clearFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        quickFilterSelect.value = 'all';
        fromDateInput.value = '';
        toDateInput.value = '';
        applyFiltersAndRender();
      });

    } catch (err) {
      showToast(err.message || 'Failed to load invoices list', 'error');
    }

    // Core filter application algorithm
    function applyFiltersAndRender() {
      const query = searchInput.value.toLowerCase().trim();
      const fromDate = fromDateInput.value;
      const toDate = toDateInput.value;

      // Filter allBills array
      const filtered = allBills.filter(bill => {
        // Search filter matches invoice no or customer
        const matchesSearch = !query || 
          bill.bill_number.toLowerCase().includes(query) || 
          bill.customer_name.toLowerCase().includes(query);

        // Date range checks
        const matchesFromDate = !fromDate || bill.bill_date >= fromDate;
        const matchesToDate = !toDate || bill.bill_date <= toDate;

        return matchesSearch && matchesFromDate && matchesToDate;
      });

      // 1. Recalculate and update stats counters
      const totalBills = filtered.length;
      const totalRevenue = filtered.reduce((sum, b) => sum + b.total, 0);
      const unpaidBills = filtered.filter(b => b.status === 'unpaid').length;

      document.getElementById('stats-total-bills').textContent = totalBills;
      document.getElementById('stats-revenue').textContent = `${currencySymbol} ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      document.getElementById('stats-unpaid').textContent = unpaidBills;

      // 2. Render invoices table
      if (filtered.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 3rem;">
              <i class="fa-regular fa-folder-open" style="font-size: 2.5rem; margin-bottom: 1rem; display: block; color: var(--glass-border);"></i>
              ${t('noBills')}
            </td>
          </tr>
        `;
      } else {
        tableBody.innerHTML = filtered.map(bill => {
          const statusBadge = bill.status === 'paid' ? 'badge-paid' : 'badge-unpaid';
          return `
            <tr id="bill-row-${bill.id}">
              <td style="font-weight: 600; color: #fff;">${bill.bill_number}</td>
              <td>${new Date(bill.bill_date).toLocaleDateString()}</td>
              <td>
                <div style="font-weight: 500;">${bill.customer_name}</div>
                <div style="font-size: 0.8rem; color: var(--text-muted);">${bill.customer_email || ''}</div>
              </td>
              <td style="font-weight: 600; color: #fff;">${currencySymbol} ${bill.total.toFixed(2)}</td>
              <td><span class="badge ${statusBadge}">${t(bill.status)}</span></td>
              <td style="text-align: right; display: flex; gap: 0.5rem; justify-content: flex-end;">
                ${bill.status === 'unpaid' ? `
                  <button class="btn btn-success btn-sm mark-paid-btn" data-id="${bill.id}" title="${t('markPaid')}">
                    <i class="fa-solid fa-circle-check"></i>
                  </button>
                ` : ''}
                <a href="#/edit-bill/${bill.id}" class="btn btn-outline btn-sm" title="Edit">
                  <i class="fa-solid fa-pen-to-square"></i>
                </a>
                <a href="#/bill/${bill.id}" class="btn btn-secondary btn-sm">
                  <i class="fa-solid fa-eye"></i> ${t('view')}
                </a>
                <button class="btn btn-outline btn-sm download-pdf-btn" data-id="${bill.id}">
                  <i class="fa-solid fa-file-pdf" style="color: #ef4444;"></i> PDF
                </button>
                <button class="btn btn-danger btn-sm delete-bill-btn" data-id="${bill.id}">
                  <i class="fa-solid fa-trash"></i>
                </button>
              </td>
            </tr>
          `;
        }).join('');

        // Bind PDF downloads
        tableBody.querySelectorAll('.download-pdf-btn').forEach(btn => {
          btn.addEventListener('click', async (e) => {
            const id = btn.getAttribute('data-id');
            try {
              toggleLoader(true);
              const response = await fetch(`/api/bills/${id}/pdf`, {
                headers: { 'Authorization': `Bearer ${state.token}` }
              });
              if (!response.ok) throw new Error('Failed to generate PDF');
              const blob = await response.blob();
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `Invoice_${id}.pdf`;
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
        });

        // Bind quick status change (Mark as Paid)
        tableBody.querySelectorAll('.mark-paid-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-id');
            try {
              toggleLoader(true);
              await apiRequest(`/api/bills/${id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status: 'paid' })
              });
              showToast(t('billUpdated'));
              // Update local array item
              const target = allBills.find(b => b.id === parseInt(id));
              if (target) target.status = 'paid';
              applyFiltersAndRender();
            } catch (err) {
              showToast(err.message || 'Failed to update status', 'error');
            } finally {
              toggleLoader(false);
            }
          });
        });

        // Bind deletes
        tableBody.querySelectorAll('.delete-bill-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-id');
            if (!confirm('Are you sure you want to delete this invoice?')) return;
            try {
              toggleLoader(true);
              await apiRequest(`/api/bills/${id}`, { method: 'DELETE' });
              showToast(t('billDeleted'));
              
              // Remove locally and re-render
              allBills = allBills.filter(b => b.id !== parseInt(id));
              applyFiltersAndRender();
            } catch (err) {
              showToast(err.message || 'Failed to delete invoice', 'error');
            } finally {
              toggleLoader(false);
            }
          });
        });
      }

      // 3. Render charts with filtered data
      renderCharts(filtered);
    }

    // ChartJS renderer
    function renderCharts(billsData) {
      const revenueCanvas = document.getElementById('revenue-chart');
      const statusCanvas = document.getElementById('status-chart');
      if (!revenueCanvas || !statusCanvas) return;

      // Reset instances to avoid charts overlap
      if (revenueChartInstance) {
        revenueChartInstance.destroy();
      }
      if (statusChartInstance) {
        statusChartInstance.destroy();
      }

      // Aggregate revenue dataset (group and sort by dates)
      const sortedBills = [...billsData].sort((a, b) => new Date(a.bill_date) - new Date(b.bill_date));
      const dateMap = {};
      sortedBills.forEach(bill => {
        const formattedDate = new Date(bill.bill_date).toLocaleDateString();
        dateMap[formattedDate] = (dateMap[formattedDate] || 0) + bill.total;
      });

      const dates = Object.keys(dateMap);
      const revenues = Object.values(dateMap);

      const finalDates = dates.length > 0 ? dates : ['No Data'];
      const finalRevenues = revenues.length > 0 ? revenues : [0];

      // Draw Revenue Line Chart
      revenueChartInstance = new Chart(revenueCanvas, {
        type: 'line',
        data: {
          labels: finalDates,
          datasets: [{
            label: t('totalInvoiced'),
            data: finalRevenues,
            borderColor: '#6366f1',
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            fill: true,
            tension: 0.3,
            borderWidth: 2.5,
            pointBackgroundColor: '#a855f7',
            pointBorderColor: '#fff',
            pointRadius: dates.length > 15 ? 1 : 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (context) => `${currencySymbol} ${context.parsed.y.toFixed(2)}`
              }
            }
          },
          scales: {
            y: {
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              ticks: { color: '#9ca3af', font: { family: 'Inter', size: 10 } }
            },
            x: {
              grid: { display: false },
              ticks: { color: '#9ca3af', font: { family: 'Inter', size: 10 } }
            }
          }
        }
      });

      // Aggregate status dataset
      const paidCount = billsData.filter(b => b.status === 'paid').length;
      const unpaidCount = billsData.filter(b => b.status === 'unpaid').length;

      // Draw Status Doughnut Chart
      statusChartInstance = new Chart(statusCanvas, {
        type: 'doughnut',
        data: {
          labels: [t('paid'), t('unpaid')],
          datasets: [{
            data: [paidCount, unpaidCount],
            backgroundColor: ['rgba(16, 185, 129, 0.85)', 'rgba(239, 68, 68, 0.85)'],
            hoverBackgroundColor: ['#10b981', '#ef4444'],
            borderColor: 'rgba(10, 10, 22, 0.8)',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: '#9ca3af',
                boxWidth: 10,
                font: { family: 'Inter', size: 11 }
              }
            }
          },
          cutout: '70%'
        }
      });
    }
  }
};
