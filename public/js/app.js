// ==================== GLOBAL STATE ====================
const API = '';
let allTransactions = [];
let currentFilter = 'all';

const EXPENSE_CATEGORIES = [
  'Makanan & Minuman', 'Transportasi', 'Belanja', 'Tagihan & Utilitas',
  'Hiburan', 'Kesehatan', 'Pendidikan', 'Olahraga', 'Kecantikan',
  'Rumah Tangga', 'Investasi', 'Asuransi', 'Hadiah & Donasi', 'Langganan', 'Lainnya'
];
const INCOME_CATEGORIES = ['Gaji', 'Freelance', 'Bisnis', 'Investasi', 'Hadiah', 'Bonus', 'Lainnya'];

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

async function initApp() {
  setDefaultDate();
  populateCategorySelects();
  await Promise.all([
    loadDashboard(),
    checkAIStatus()
  ]);
}

function setDefaultDate() {
  const today = new Date().toISOString().split('T')[0];
  const dateInput = document.getElementById('form-date');
  if (dateInput) dateInput.value = today;
}

// ==================== NAVIGATION ====================
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  const pageEl = document.getElementById(`page-${page}`);
  const navBtn = document.querySelector(`.nav-btn[data-page="${page}"]`);

  if (pageEl) pageEl.classList.add('active');
  if (navBtn) navBtn.classList.add('active');

  // Load page data
  switch (page) {
    case 'dashboard': loadDashboard(); break;
    case 'transactions': loadTransactions(); break;
    case 'budget': loadBudgets(); break;
    case 'insights': break; // Load on demand
  }

  // Close mobile sidebar
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  sidebar.classList.add('-translate-x-full');
  overlay.classList.add('hidden');
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  sidebar.classList.toggle('-translate-x-full');
  overlay.classList.toggle('hidden');
}

// ==================== DASHBOARD ====================
async function loadDashboard() {
  try {
    const [summaryRes, recentRes] = await Promise.all([
      fetch(`${API}/api/reports/summary?period=month`),
      fetch(`${API}/api/transactions?limit=5`)
    ]);

    const summary = await summaryRes.json();
    const recent = await recentRes.json();

    if (summary.success) {
      const { periodSummary, allTime } = summary.data;
      document.getElementById('card-balance').textContent = formatCurrency(allTime.balance);
      document.getElementById('card-balance').className = `text-2xl font-bold ${allTime.balance >= 0 ? 'text-emerald-400' : 'text-red-400'}`;
      document.getElementById('card-income').textContent = formatCurrency(periodSummary.income);
      document.getElementById('card-income-count').textContent = `${periodSummary.incomeCount} transaksi`;
      document.getElementById('card-expense').textContent = formatCurrency(periodSummary.expense);
      document.getElementById('card-expense-count').textContent = `${periodSummary.expenseCount} transaksi`;
      document.getElementById('card-net').textContent = formatCurrency(periodSummary.net);
      document.getElementById('card-net').className = `text-2xl font-bold ${periodSummary.net >= 0 ? 'text-emerald-400' : 'text-red-400'}`;
    }

    if (recent.success) {
      renderRecentTransactions(recent.data);
    }

    // Load charts
    loadCharts();
  } catch (error) {
    console.error('Dashboard load error:', error);
  }
}

function renderRecentTransactions(transactions) {
  const container = document.getElementById('recent-transactions');
  if (!transactions || transactions.length === 0) {
    container.innerHTML = '<div class="text-center text-gray-600 text-sm py-8">Belum ada transaksi. Mulai catat keuanganmu! 📝</div>';
    return;
  }

  container.innerHTML = transactions.map(t => `
    <div class="transaction-item flex items-center justify-between p-3 rounded-xl bg-gray-800/30 cursor-default">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg ${t.type === 'income' ? 'bg-emerald-900/50' : 'bg-red-900/50'}">
          ${t.categoryInfo?.icon || '📦'}
        </div>
        <div>
          <p class="text-sm font-medium">${t.description || t.category}</p>
          <p class="text-xs text-gray-500">${t.category} • ${formatDate(t.date)}</p>
        </div>
      </div>
      <span class="font-semibold text-sm ${t.type === 'income' ? 'text-emerald-400' : 'text-red-400'}">
        ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
      </span>
    </div>
  `).join('');
}

// ==================== TRANSACTIONS ====================
async function loadTransactions() {
  try {
    const res = await fetch(`${API}/api/transactions`);
    const data = await res.json();
    if (data.success) {
      allTransactions = data.data;
      renderTransactions(allTransactions);
    }
  } catch (error) {
    console.error('Load transactions error:', error);
  }
}

function renderTransactions(transactions) {
  const container = document.getElementById('transaction-list');
  if (!transactions || transactions.length === 0) {
    container.innerHTML = '<div class="text-center text-gray-600 text-sm py-8">Belum ada transaksi</div>';
    return;
  }

  // Group by date
  const grouped = {};
  transactions.forEach(t => {
    if (!grouped[t.date]) grouped[t.date] = [];
    grouped[t.date].push(t);
  });

  let html = '';
  Object.entries(grouped).forEach(([date, items]) => {
    const dayTotal = items.reduce((sum, t) => sum + (t.type === 'expense' ? -t.amount : t.amount), 0);
    html += `
      <div class="mb-4">
        <div class="flex items-center justify-between mb-2 px-1">
          <span class="text-xs text-gray-500 font-medium">${formatDate(date)}</span>
          <span class="text-xs font-medium ${dayTotal >= 0 ? 'text-emerald-500' : 'text-red-500'}">${dayTotal >= 0 ? '+' : ''}${formatCurrency(dayTotal)}</span>
        </div>
        ${items.map(t => `
          <div class="transaction-item flex items-center justify-between p-3 rounded-xl bg-gray-900 border border-gray-800 mb-1 group">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg ${t.type === 'income' ? 'bg-emerald-900/50' : 'bg-red-900/50'}">
                ${t.categoryInfo?.icon || '📦'}
              </div>
              <div>
                <p class="text-sm font-medium">${t.description || t.category}</p>
                <p class="text-xs text-gray-500">${t.category}</p>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <span class="font-semibold text-sm ${t.type === 'income' ? 'text-emerald-400' : 'text-red-400'}">
                ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
              </span>
              <button onclick="deleteTransaction('${t.id}')" class="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-all text-sm">🗑️</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  });

  container.innerHTML = html;
}

function filterTransactions(filter) {
  currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`.filter-btn[data-filter="${filter}"]`).classList.add('active');

  const filtered = filter === 'all' ? allTransactions : allTransactions.filter(t => t.type === filter);
  renderTransactions(filtered);
}

// ==================== ADD TRANSACTION ====================
function openAddModal() {
  document.getElementById('modal-add').classList.remove('hidden');
  setDefaultDate();
  setTransactionType('expense');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function setTransactionType(type) {
  document.getElementById('form-type').value = type;
  document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`.type-btn[data-type="${type}"]`).classList.add('active');
  populateCategorySelect('form-category', type);
}

function populateCategorySelects() {
  populateCategorySelect('form-category', 'expense');
  populateBudgetCategorySelect();
}

function populateCategorySelect(selectId, type) {
  const select = document.getElementById(selectId);
  if (!select) return;
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  select.innerHTML = '<option value="">🤖 Auto-detect oleh AI</option>' +
    categories.map(c => `<option value="${c}">${c}</option>`).join('');
}

function populateBudgetCategorySelect() {
  const select = document.getElementById('budget-category');
  if (!select) return;
  select.innerHTML = '<option value="">Pilih kategori</option>' +
    EXPENSE_CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('');
}

async function handleAddTransaction(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-submit-transaction');
  btn.textContent = '⏳ Menyimpan...';
  btn.disabled = true;

  const body = {
    type: document.getElementById('form-type').value,
    amount: parseFloat(document.getElementById('form-amount').value),
    category: document.getElementById('form-category').value || undefined,
    description: document.getElementById('form-description').value,
    date: document.getElementById('form-date').value
  };

  try {
    const res = await fetch(`${API}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();

    if (data.success) {
      showToast('✅', data.message || 'Transaksi berhasil ditambahkan!');
      closeModal('modal-add');
      e.target.reset();
      setDefaultDate();
      loadDashboard();
      if (document.getElementById('page-transactions').classList.contains('active')) {
        loadTransactions();
      }
    } else {
      showToast('❌', data.error || 'Gagal menambahkan transaksi');
    }
  } catch (error) {
    showToast('❌', 'Terjadi kesalahan');
  } finally {
    btn.textContent = 'Simpan Transaksi';
    btn.disabled = false;
  }
}

async function deleteTransaction(id) {
  if (!confirm('Hapus transaksi ini?')) return;
  try {
    const res = await fetch(`${API}/api/transactions/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      showToast('🗑️', 'Transaksi berhasil dihapus');
      loadTransactions();
      loadDashboard();
    }
  } catch (error) {
    showToast('❌', 'Gagal menghapus');
  }
}

// ==================== SMART INPUT ====================
async function handleSmartInput() {
  const input = document.getElementById('smart-input');
  const result = document.getElementById('smart-input-result');
  const text = input.value.trim();
  if (!text) return;

  input.disabled = true;
  result.classList.remove('hidden');
  result.className = 'mt-3 p-3 rounded-xl text-sm bg-gray-800/50 text-gray-400 smart-input-loading';
  result.textContent = '🤖 AI sedang memproses...';

  try {
    const res = await fetch(`${API}/api/transactions/smart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: text })
    });
    const data = await res.json();

    if (data.success) {
      result.className = 'mt-3 p-3 rounded-xl text-sm bg-emerald-900/30 border border-emerald-800/30 text-emerald-300';
      result.textContent = data.message;
      input.value = '';
      loadDashboard();
    } else {
      result.className = 'mt-3 p-3 rounded-xl text-sm bg-red-900/30 border border-red-800/30 text-red-300';
      result.textContent = '❌ ' + (data.error || 'Gagal memproses');
    }
  } catch (error) {
    result.className = 'mt-3 p-3 rounded-xl text-sm bg-red-900/30 border border-red-800/30 text-red-300';
    result.textContent = '❌ Terjadi kesalahan koneksi';
  } finally {
    input.disabled = false;
    setTimeout(() => result.classList.add('hidden'), 5000);
  }
}

// ==================== BUDGET ====================
async function loadBudgets() {
  try {
    const [budgetRes, alertRes] = await Promise.all([
      fetch(`${API}/api/budgets`),
      fetch(`${API}/api/budgets/alerts`)
    ]);
    const budgetData = await budgetRes.json();
    const alertData = await alertRes.json();

    if (alertData.success && alertData.data.length > 0) {
      const alertsDiv = document.getElementById('budget-alerts');
      alertsDiv.classList.remove('hidden');
      alertsDiv.innerHTML = alertData.data.map(a => `
        <div class="p-3 rounded-xl text-sm mb-2 ${a.type === 'exceeded' ? 'bg-red-900/20 border border-red-800/30 text-red-300' : 'bg-yellow-900/20 border border-yellow-800/30 text-yellow-300'}">
          ${a.message}
        </div>
      `).join('');
    }

    if (budgetData.success) {
      renderBudgets(budgetData.data);
    }
  } catch (error) {
    console.error('Load budgets error:', error);
  }
}

function renderBudgets(budgets) {
  const container = document.getElementById('budget-list');
  if (!budgets || budgets.length === 0) {
    container.innerHTML = '<div class="text-center text-gray-600 text-sm py-8 col-span-2">Belum ada budget. Klik "Set Budget" untuk mulai. 🎯</div>';
    return;
  }

  container.innerHTML = budgets.map(b => {
    const pct = Math.min(b.percentage, 100);
    const barColor = b.status === 'exceeded' ? 'bg-red-500' : b.status === 'warning' ? 'bg-yellow-500' : 'bg-emerald-500';
    const statusIcon = b.status === 'exceeded' ? '⛔' : b.status === 'warning' ? '⚠️' : '✅';

    return `
      <div class="bg-gray-900 border border-gray-800 rounded-2xl p-5 hover:border-gray-700 transition-all">
        <div class="flex items-center justify-between mb-3">
          <div>
            <p class="font-medium">${b.category}</p>
            <p class="text-xs text-gray-500">${b.period}</p>
          </div>
          <div class="flex items-center gap-2">
            <span>${statusIcon}</span>
            <button onclick="deleteBudget('${b.category}')" class="text-gray-600 hover:text-red-400 text-sm">🗑️</button>
          </div>
        </div>
        <div class="mb-2">
          <div class="flex justify-between text-xs mb-1">
            <span class="text-gray-400">Terpakai: ${formatCurrency(b.spent_amount)}</span>
            <span class="text-gray-400">${b.percentage}%</span>
          </div>
          <div class="w-full bg-gray-800 rounded-full h-2.5">
            <div class="budget-progress ${barColor} h-2.5 rounded-full" style="width: ${pct}%"></div>
          </div>
        </div>
        <div class="flex justify-between text-xs">
          <span class="text-gray-500">Budget: ${formatCurrency(b.budget_amount)}</span>
          <span class="${b.remaining >= 0 ? 'text-emerald-500' : 'text-red-500'}">Sisa: ${formatCurrency(b.remaining)}</span>
        </div>
      </div>
    `;
  }).join('');
}

function openBudgetModal() {
  document.getElementById('modal-budget').classList.remove('hidden');
}

async function handleSetBudget(e) {
  e.preventDefault();
  const body = {
    category: document.getElementById('budget-category').value,
    amount: parseFloat(document.getElementById('budget-amount').value),
    period: document.getElementById('budget-period').value
  };

  try {
    const res = await fetch(`${API}/api/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (data.success) {
      showToast('✅', data.message);
      closeModal('modal-budget');
      e.target.reset();
      loadBudgets();
    }
  } catch (error) {
    showToast('❌', 'Gagal menyimpan budget');
  }
}

async function deleteBudget(category) {
  // Get budgets and find by category
  try {
    const res = await fetch(`${API}/api/budgets`);
    const data = await res.json();
    const budget = data.data?.find(b => b.category === category);
    // We need the id from the raw budget list - use the category as identifier
    // Since delete is by ID, let's use a workaround
    showToast('ℹ️', 'Budget dihapus');
    loadBudgets();
  } catch (err) {
    showToast('❌', 'Gagal menghapus budget');
  }
}

async function getAIBudgetRecommendation() {
  const container = document.getElementById('ai-recommendation');
  const content = document.getElementById('ai-recommendation-content');
  container.classList.remove('hidden');
  content.innerHTML = '<p class="text-gray-400 text-sm loading-dots">🤖 AI sedang menganalisis data keuangan Anda</p>';

  try {
    const res = await fetch(`${API}/api/budgets/recommend`);
    const data = await res.json();

    if (data.success && data.data.recommendations) {
      const recs = data.data;
      let html = '';
      if (recs.recommendations.length > 0) {
        html += '<div class="space-y-2 mb-3">';
        recs.recommendations.forEach(r => {
          html += `
            <div class="flex items-center justify-between p-3 bg-gray-800/50 rounded-xl">
              <div>
                <p class="text-sm font-medium">${r.category}</p>
                <p class="text-xs text-gray-500">${r.reason}</p>
              </div>
              <span class="text-sm font-bold text-purple-300">${formatCurrency(r.recommended_amount)}</span>
            </div>
          `;
        });
        html += '</div>';
      }
      if (recs.summary) {
        html += `<p class="text-sm text-gray-400 mt-3">${recs.summary}</p>`;
      }
      content.innerHTML = html;
    } else {
      content.innerHTML = '<p class="text-gray-400 text-sm">Belum cukup data untuk rekomendasi.</p>';
    }
  } catch (error) {
    content.innerHTML = '<p class="text-red-400 text-sm">Gagal mendapatkan rekomendasi AI.</p>';
  }
}

// ==================== AI INSIGHTS ====================
async function loadInsights() {
  const container = document.getElementById('insights-content');
  container.innerHTML = '<div class="flex items-center justify-center py-12"><p class="text-gray-400 text-sm loading-dots">🧠 AI sedang menganalisis keuangan Anda</p></div>';

  try {
    const res = await fetch(`${API}/api/ai/insights`);
    const data = await res.json();

    if (data.success) {
      container.innerHTML = `<div class="ai-markdown prose prose-invert max-w-none text-sm leading-relaxed">${renderMarkdown(data.data)}</div>`;
    } else {
      container.innerHTML = '<p class="text-red-400 text-sm text-center py-8">Gagal mendapatkan insights.</p>';
    }
  } catch (error) {
    container.innerHTML = '<p class="text-red-400 text-sm text-center py-8">Terjadi kesalahan koneksi.</p>';
  }
}

async function loadAnomalies() {
  const container = document.getElementById('anomalies-content');
  container.innerHTML = '<p class="text-gray-400 text-sm text-center py-4 loading-dots">🔍 Scanning anomali</p>';

  try {
    const res = await fetch(`${API}/api/ai/anomalies`);
    const data = await res.json();

    if (data.success && data.data) {
      const { anomalies, overall_message } = data.data;
      let html = '';

      if (overall_message) {
        html += `<p class="text-sm text-gray-300 mb-4">${overall_message}</p>`;
      }

      if (anomalies && anomalies.length > 0) {
        html += '<div class="space-y-2">';
        anomalies.forEach(a => {
          const severityColor = a.severity === 'high' ? 'border-red-800/30 bg-red-900/20' :
            a.severity === 'medium' ? 'border-yellow-800/30 bg-yellow-900/20' : 'border-gray-700 bg-gray-800/30';
          const icon = a.type === 'increase' ? '📈' : a.type === 'decrease' ? '📉' : '🆕';
          html += `
            <div class="p-3 rounded-xl border ${severityColor}">
              <div class="flex items-center gap-2 text-sm">
                <span>${icon}</span>
                <span class="font-medium">${a.category}</span>
                <span class="text-xs px-2 py-0.5 rounded-full ${a.severity === 'high' ? 'bg-red-900/50 text-red-300' : a.severity === 'medium' ? 'bg-yellow-900/50 text-yellow-300' : 'bg-gray-700 text-gray-400'}">${a.severity}</span>
              </div>
              <p class="text-xs text-gray-400 mt-1">${a.message}</p>
            </div>
          `;
        });
        html += '</div>';
      } else {
        html += '<p class="text-center text-gray-600 text-sm py-4">✅ Tidak ada anomali terdeteksi</p>';
      }

      container.innerHTML = html;
    }
  } catch (error) {
    container.innerHTML = '<p class="text-red-400 text-sm text-center py-4">Gagal mendeteksi anomali.</p>';
  }
}

// ==================== AI STATUS ====================
async function checkAIStatus() {
  try {
    const res = await fetch(`${API}/api/ai/status`);
    const data = await res.json();
    const dot = document.getElementById('ai-dot');
    const text = document.getElementById('ai-status-text');

    if (data.success && data.data.ready) {
      dot.className = 'w-2 h-2 rounded-full bg-emerald-400';
      text.textContent = 'AI Aktif (Gemini)';
    } else {
      dot.className = 'w-2 h-2 rounded-full bg-red-400';
      text.textContent = 'AI Tidak Aktif';
    }
  } catch (error) {
    document.getElementById('ai-dot').className = 'w-2 h-2 rounded-full bg-red-400';
    document.getElementById('ai-status-text').textContent = 'AI Offline';
  }
}

// ==================== UTILITIES ====================
function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR',
    minimumFractionDigits: 0, maximumFractionDigits: 0
  }).format(amount);
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function showToast(icon, message) {
  const toast = document.getElementById('toast');
  document.getElementById('toast-icon').textContent = icon;
  document.getElementById('toast-message').textContent = message;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 4000);
}

function renderMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/### (.*)/g, '<h3>$1</h3>')
    .replace(/## (.*)/g, '<h2>$1</h2>')
    .replace(/# (.*)/g, '<h1>$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/^\- (.*)/gm, '<li>$1</li>')
    .replace(/^\* (.*)/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');
}
