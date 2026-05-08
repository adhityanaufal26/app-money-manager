const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();
const { transactionOps, getDateRange } = require('../models/database');
const { categorizeTransaction, parseTransactionInput } = require('../services/aiService');
const { getCategoryInfo } = require('../utils/categories');

// GET /api/transactions - Get all transactions with optional filters
router.get('/', (req, res) => {
  try {
    const { type, category, period, startDate, endDate, limit } = req.query;

    let transactions;

    if (startDate && endDate) {
      transactions = transactionOps.getByDateRange(startDate, endDate);
    } else if (period) {
      const range = getDateRange(period);
      transactions = transactionOps.getByDateRange(range.startDate, range.endDate);
    } else if (category) {
      transactions = transactionOps.getByCategory(category);
    } else if (type) {
      transactions = transactionOps.getByType(type);
    } else if (limit) {
      transactions = transactionOps.getRecentTransactions(parseInt(limit));
    } else {
      transactions = transactionOps.getAll();
    }

    // Add category info
    transactions = transactions.map(t => ({
      ...t,
      categoryInfo: getCategoryInfo(t.category, t.type)
    }));

    res.json({ success: true, data: transactions, count: transactions.length });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/transactions/:id - Get single transaction
router.get('/:id', (req, res) => {
  try {
    const transaction = transactionOps.getById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ success: false, error: 'Transaksi tidak ditemukan' });
    }
    transaction.categoryInfo = getCategoryInfo(transaction.category, transaction.type);
    res.json({ success: true, data: transaction });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/transactions - Create new transaction
router.post('/', async (req, res) => {
  try {
    let { type, amount, category, description, date } = req.body;

    // Validate required fields
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Amount harus lebih dari 0' });
    }
    if (!type || !['income', 'expense'].includes(type)) {
      return res.status(400).json({ success: false, error: 'Type harus "income" atau "expense"' });
    }

    // Auto-categorize if no category provided
    if (!category && description) {
      category = await categorizeTransaction(description, type);
    } else if (!category) {
      category = 'Lainnya';
    }

    // Default date to today
    if (!date) {
      date = new Date().toISOString().split('T')[0];
    }

    const id = uuidv4();
    const transaction = { id, type, amount, category, description: description || '', date };

    transactionOps.insert(transaction);

    const saved = transactionOps.getById(id);
    saved.categoryInfo = getCategoryInfo(saved.category, saved.type);

    res.status(201).json({ 
      success: true, 
      data: saved, 
      message: `Transaksi berhasil ditambahkan${!req.body.category ? ' (kategori otomatis: ' + category + ')' : ''}` 
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/transactions/smart - Create transaction from natural language
router.post('/smart', async (req, res) => {
  try {
    const { input } = req.body;

    if (!input) {
      return res.status(400).json({ success: false, error: 'Input teks diperlukan' });
    }

    const parsed = await parseTransactionInput(input);

    if (!parsed) {
      return res.status(400).json({ 
        success: false, 
        error: 'Tidak dapat memparse input. Coba format: "beli makan 35000" atau "gaji 5000000"' 
      });
    }

    // Auto-categorize
    const category = await categorizeTransaction(parsed.description, parsed.type);

    const id = uuidv4();
    const transaction = {
      id,
      type: parsed.type,
      amount: parsed.amount,
      category,
      description: parsed.description,
      date: parsed.date
    };

    transactionOps.insert(transaction);

    const saved = transactionOps.getById(id);
    saved.categoryInfo = getCategoryInfo(saved.category, saved.type);

    res.status(201).json({
      success: true,
      data: saved,
      parsed: parsed,
      message: `✨ AI berhasil memparse: ${parsed.type === 'income' ? 'Pemasukan' : 'Pengeluaran'} ${parsed.description} - Rp ${parsed.amount.toLocaleString('id-ID')} [${category}]`
    });
  } catch (error) {
    console.error('Smart transaction error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/transactions/:id - Update transaction
router.put('/:id', async (req, res) => {
  try {
    const existing = transactionOps.getById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Transaksi tidak ditemukan' });
    }

    const { type, amount, category, description, date } = req.body;

    const updated = {
      id: req.params.id,
      type: type || existing.type,
      amount: amount || existing.amount,
      category: category || existing.category,
      description: description !== undefined ? description : existing.description,
      date: date || existing.date
    };

    transactionOps.update(updated);

    const result = transactionOps.getById(req.params.id);
    result.categoryInfo = getCategoryInfo(result.category, result.type);

    res.json({ success: true, data: result, message: 'Transaksi berhasil diupdate' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/transactions/:id - Delete transaction
router.delete('/:id', (req, res) => {
  try {
    const existing = transactionOps.getById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Transaksi tidak ditemukan' });
    }

    transactionOps.delete(req.params.id);
    res.json({ success: true, message: 'Transaksi berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
