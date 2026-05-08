// ==================== CHART.JS INTEGRATION ====================
let categoryChart = null;
let trendChart = null;

const CHART_COLORS = [
  '#10B981', '#06B6D4', '#8B5CF6', '#F59E0B', '#EF4444',
  '#EC4899', '#6366F1', '#14B8A6', '#F97316', '#84CC16',
  '#22D3EE', '#A78BFA', '#FB923C', '#34D399', '#FBBF24'
];

async function loadCharts() {
  try {
    const [catRes, trendRes] = await Promise.all([
      fetch('/api/reports/categories?period=month&type=expense'),
      fetch('/api/reports/trend')
    ]);
    const catData = await catRes.json();
    const trendData = await trendRes.json();

    if (catData.success) renderCategoryChart(catData.data);
    if (trendData.success) renderTrendChart(trendData.data);
  } catch (e) {
    console.error('Charts error:', e);
  }
}

function renderCategoryChart(data) {
  const canvas = document.getElementById('chart-categories');
  const noData = document.getElementById('no-category-data');
  if (!data || data.length === 0) {
    canvas.style.display = 'none';
    noData.classList.remove('hidden');
    return;
  }
  canvas.style.display = 'block';
  noData.classList.add('hidden');

  if (categoryChart) categoryChart.destroy();
  categoryChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: data.map(d => d.category),
      datasets: [{
        data: data.map(d => d.total),
        backgroundColor: CHART_COLORS.slice(0, data.length),
        borderWidth: 0, hoverOffset: 8
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { color: '#9CA3AF', font: { size: 11 }, padding: 12, usePointStyle: true, pointStyleWidth: 8 } },
        tooltip: {
          backgroundColor: '#1F2937', titleColor: '#F3F4F6', bodyColor: '#D1D5DB', borderColor: '#374151', borderWidth: 1, padding: 12,
          callbacks: { label: ctx => ` ${ctx.label}: Rp ${ctx.raw.toLocaleString('id-ID')} (${data[ctx.dataIndex].percentage}%)` }
        }
      }, cutout: '65%'
    }
  });
}

function renderTrendChart(data) {
  const canvas = document.getElementById('chart-trend');
  const noData = document.getElementById('no-trend-data');
  if (!data || data.length === 0) {
    canvas.style.display = 'none';
    noData.classList.remove('hidden');
    return;
  }
  canvas.style.display = 'block';
  noData.classList.add('hidden');

  if (trendChart) trendChart.destroy();
  trendChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: data.map(d => { const [y, m] = d.month.split('-'); return `${['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des'][parseInt(m)-1]} ${y.slice(2)}`; }),
      datasets: [
        { label: 'Pemasukan', data: data.map(d => d.income), backgroundColor: 'rgba(16, 185, 129, 0.7)', borderRadius: 6 },
        { label: 'Pengeluaran', data: data.map(d => d.expense), backgroundColor: 'rgba(239, 68, 68, 0.7)', borderRadius: 6 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: '#9CA3AF', font: { size: 11 }, usePointStyle: true, pointStyleWidth: 8, padding: 12 } },
        tooltip: { backgroundColor: '#1F2937', titleColor: '#F3F4F6', bodyColor: '#D1D5DB', borderColor: '#374151', borderWidth: 1, padding: 12,
          callbacks: { label: ctx => ` ${ctx.dataset.label}: Rp ${ctx.raw.toLocaleString('id-ID')}` } }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#6B7280', font: { size: 10 } } },
        y: { grid: { color: '#1F2937' }, ticks: { color: '#6B7280', font: { size: 10 }, callback: v => v >= 1000000 ? (v/1000000)+'jt' : v >= 1000 ? (v/1000)+'rb' : v } }
      }
    }
  });
}
