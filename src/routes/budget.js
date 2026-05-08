const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const { budgetOps, getDateRange } = require('../models/database');
const { getBudgetRecommendation } = require('../services/aiService');
const { formatCurrency } = require('../utils/categories');

// GET /api/budgets - Get all budgets with spending data
router.get('/', (req, res) => {
  try {
    const { startDate, endDate } = getDateRange('month');
    const budgets = budgetOps.getBudgetVsActual(startDate, endDate);

    const enriched = budgets.map(b => ({
      ...b,
      remaining: b.budget_amount - b.spent_amount,
      percentage: b.budget_amount > 0 ? Math.round((b.spent_amount / b.budget_amount) * 100) : 0,
      status: b.spent_amount >= b.budget_amount ? 'exceeded' : 
              b.spent_amount >= b.budget_amount * 0.8 ? 'warning' : 'ok'
    }));

    res.json({ success: true, data: enriched });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/budgets - Create or update budget
router.post('/', (req, res) => {
  try {
    const { category, amount, period } = req.body;

    if (!category) {
      return res.status(400).json({ success: false, error: 'Kategori diperlukan' });
    }
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Amount harus lebih dari 0' });
    }

    const id = uuidv4();
    budgetOps.upsert({
      id,
      category,
      amount,
      period: period || 'monthly'
    });

    const budgets = budgetOps.getAll();
    res.status(201).json({ 
      success: true, 
      data: budgets,
      message: `Budget ${category} diatur ke ${formatCurrency(amount)}/${period || 'monthly'}` 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/budgets/:id - Delete budget
router.delete('/:id', (req, res) => {
  try {
    budgetOps.delete(req.params.id);
    res.json({ success: true, message: 'Budget berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/budgets/alerts - Get budget alerts
router.get('/alerts', (req, res) => {
  try {
    const { startDate, endDate } = getDateRange('month');
    const budgets = budgetOps.getBudgetVsActual(startDate, endDate);

    const alerts = budgets
      .filter(b => b.spent_amount >= b.budget_amount * 0.8)
      .map(b => ({
        category: b.category,
        budget: b.budget_amount,
        spent: b.spent_amount,
        percentage: Math.round((b.spent_amount / b.budget_amount) * 100),
        type: b.spent_amount >= b.budget_amount ? 'exceeded' : 'warning',
        message: b.spent_amount >= b.budget_amount 
          ? `⛔ ${b.category}: Budget terlampaui! ${formatCurrency(b.spent_amount)} / ${formatCurrency(b.budget_amount)}`
          : `⚠️ ${b.category}: Hampir mencapai budget (${Math.round((b.spent_amount / b.budget_amount) * 100)}%)`
      }));

    res.json({ success: true, data: alerts });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/budgets/recommend - Get AI budget recommendations
router.get('/recommend', async (req, res) => {
  try {
    const recommendation = await getBudgetRecommendation();
    res.json({ success: true, data: recommendation });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
