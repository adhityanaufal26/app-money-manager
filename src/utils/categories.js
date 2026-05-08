// Default expense categories with icons and colors
const EXPENSE_CATEGORIES = {
  'Makanan & Minuman': { icon: '🍔', color: '#FF6384' },
  'Transportasi': { icon: '🚗', color: '#36A2EB' },
  'Belanja': { icon: '🛍️', color: '#FFCE56' },
  'Tagihan & Utilitas': { icon: '💡', color: '#4BC0C0' },
  'Hiburan': { icon: '🎮', color: '#9966FF' },
  'Kesehatan': { icon: '🏥', color: '#FF9F40' },
  'Pendidikan': { icon: '📚', color: '#FF6384' },
  'Olahraga': { icon: '⚽', color: '#C9CBCF' },
  'Kecantikan': { icon: '💄', color: '#FF99CC' },
  'Rumah Tangga': { icon: '🏠', color: '#66BB6A' },
  'Investasi': { icon: '📈', color: '#42A5F5' },
  'Asuransi': { icon: '🛡️', color: '#7E57C2' },
  'Hadiah & Donasi': { icon: '🎁', color: '#EC407A' },
  'Langganan': { icon: '📱', color: '#26C6DA' },
  'Lainnya': { icon: '📦', color: '#78909C' }
};

const INCOME_CATEGORIES = {
  'Gaji': { icon: '💰', color: '#4CAF50' },
  'Freelance': { icon: '💻', color: '#8BC34A' },
  'Bisnis': { icon: '🏢', color: '#CDDC39' },
  'Investasi': { icon: '📈', color: '#FFC107' },
  'Hadiah': { icon: '🎁', color: '#FF9800' },
  'Bonus': { icon: '🎉', color: '#FF5722' },
  'Lainnya': { icon: '💵', color: '#607D8B' }
};

const ALL_CATEGORIES = {
  expense: EXPENSE_CATEGORIES,
  income: INCOME_CATEGORIES
};

function getCategoryList(type = 'expense') {
  return Object.keys(type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES);
}

function getCategoryInfo(category, type = 'expense') {
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return categories[category] || { icon: '📦', color: '#78909C' };
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}

module.exports = {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  ALL_CATEGORIES,
  getCategoryList,
  getCategoryInfo,
  formatCurrency
};
