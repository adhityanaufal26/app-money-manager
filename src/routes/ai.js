const express = require('express');
const router = express.Router();
const { chat, getFinancialInsights, detectAnomalies, isAIReady } = require('../services/aiService');
const { chatOps } = require('../models/database');

// GET /api/ai/status - Check AI status
router.get('/status', (req, res) => {
  res.json({
    success: true,
    data: {
      ready: isAIReady(),
      message: isAIReady() 
        ? '✅ AI siap digunakan' 
        : '⚠️ AI belum aktif. Silakan atur GEMINI_API_KEY di file .env'
    }
  });
});

// POST /api/ai/chat - Chat with AI financial advisor
router.post('/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: 'Pesan diperlukan' });
    }

    // Save user message
    chatOps.insert({ role: 'user', message });

    // Get recent chat history for context
    const recentHistory = chatOps.getRecent(20).reverse();

    // Get AI response
    const response = await chat(message, recentHistory);

    // Save AI response
    chatOps.insert({ role: 'assistant', message: response });

    res.json({
      success: true,
      data: {
        role: 'assistant',
        message: response
      }
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/ai/chat/history - Get chat history
router.get('/chat/history', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const history = chatOps.getRecent(limit).reverse();
    res.json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/ai/chat/history - Clear chat history
router.delete('/chat/history', (req, res) => {
  try {
    chatOps.clearAll();
    res.json({ success: true, message: 'Riwayat chat berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/ai/insights - Get AI financial insights
router.get('/insights', async (req, res) => {
  try {
    const insights = await getFinancialInsights();
    res.json({ success: true, data: insights });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/ai/anomalies - Detect spending anomalies
router.get('/anomalies', async (req, res) => {
  try {
    const anomalies = await detectAnomalies();
    res.json({ success: true, data: anomalies });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
