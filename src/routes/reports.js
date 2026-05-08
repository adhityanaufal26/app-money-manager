const express = require('express');
const router = express.Router();
const { transactionOps, getDateRange } = require('../models/database');

// GET /api/reports/summary - Get financial summary
router.get('/summary', (req, res) => {
  try {
    const period = req.query.period || 'month';
    const { startDate, endDate } = getDateRange(period);
    
    const summary = transactionOps.getSummaryByPeriod(startDate, endDate);
    const balance = transactionOps.getTotalBalance();

    const periodIncome = summary.find(s => s.type === 'income')?.total || 0;
    const periodExpense = summary.find(s => s.type === 'expense')?.total || 0;
    const periodIncomeCount = summary.find(s => s.type === 'income')?.count || 0;
    const periodExpenseCount = summary.find(s => s.type === 'expense')?.count || 0;

    res.json({
      success: true,
      data: {
        period: { startDate, endDate, type: period },
        periodSummary: {
          income: periodIncome,
          expense: periodExpense,
          net: periodIncome - periodExpense,
          incomeCount: periodIncomeCount,
          expenseCount: periodExpenseCount,
          totalTransactions: periodIncomeCount + periodExpenseCount
        },
        allTime: {
          totalIncome: balance.total_income,
          totalExpense: balance.total_expense,
          balance: balance.total_income - balance.total_expense
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/reports/categories - Get category breakdown
router.get('/categories', (req, res) => {
  try {
    const period = req.query.period || 'month';
    const type = req.query.type || 'expense';
    const { startDate, endDate } = getDateRange(period);

    const breakdown = transactionOps.getCategoryBreakdown(startDate, endDate);
    const filtered = breakdown.filter(b => b.type === type);

    const total = filtered.reduce((sum, b) => sum + b.total, 0);
    const enriched = filtered.map(b => ({
      ...b,
      percentage: total > 0 ? Math.round((b.total / total) * 100) : 0
    }));

    res.json({ success: true, data: enriched, total });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/reports/trend - Get monthly trend
router.get('/trend', (req, res) => {
  try {
    const trend = transactionOps.getMonthlyTrend();
    
    // Restructure data for chart
    const months = [...new Set(trend.map(t => t.month))].sort();
    const chartData = months.map(month => {
      const income = trend.find(t => t.month === month && t.type === 'income');
      const expense = trend.find(t => t.month === month && t.type === 'expense');
      return {
        month,
        income: income?.total || 0,
        expense: expense?.total || 0,
        net: (income?.total || 0) - (expense?.total || 0),
        incomeCount: income?.count || 0,
        expenseCount: expense?.count || 0
      };
    });

    res.json({ success: true, data: chartData });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/reports/daily - Get daily spending for current period
router.get('/daily', (req, res) => {
  try {
    const period = req.query.period || 'month';
    const { startDate, endDate } = getDateRange(period);

    const daily = transactionOps.getDailySpending(startDate, endDate);

    res.json({ success: true, data: daily });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/reports/top-expenses - Get top expense categories
router.get('/top-expenses', (req, res) => {
  try {
    const period = req.query.period || 'month';
    const { startDate, endDate } = getDateRange(period);

    const topExpenses = transactionOps.getTopExpenseCategories(startDate, endDate);
    const total = topExpenses.reduce((sum, t) => sum + t.total, 0);

    const enriched = topExpenses.map(t => ({
      ...t,
      percentage: total > 0 ? Math.round((t.total / total) * 100) : 0
    }));

    res.json({ success: true, data: enriched, total });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
