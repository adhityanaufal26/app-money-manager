require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const { initDatabase } = require('./src/models/database');
const { initAI } = require('./src/services/aiService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// API info
app.get('/api', (req, res) => {
  res.json({
    name: '🤖 AI Finance Manager API',
    version: '1.0.0',
    endpoints: {
      transactions: {
        'GET /api/transactions': 'Get all transactions (query: type, category, period, startDate, endDate, limit)',
        'GET /api/transactions/:id': 'Get single transaction',
        'POST /api/transactions': 'Create transaction (body: type, amount, category?, description, date?)',
        'POST /api/transactions/smart': 'Create from natural language (body: input)',
        'PUT /api/transactions/:id': 'Update transaction',
        'DELETE /api/transactions/:id': 'Delete transaction'
      },
      budgets: {
        'GET /api/budgets': 'Get all budgets with spending data',
        'POST /api/budgets': 'Create/update budget (body: category, amount, period?)',
        'DELETE /api/budgets/:id': 'Delete budget',
        'GET /api/budgets/alerts': 'Get budget alerts',
        'GET /api/budgets/recommend': 'Get AI budget recommendations'
      },
      reports: {
        'GET /api/reports/summary': 'Financial summary (query: period)',
        'GET /api/reports/categories': 'Category breakdown (query: period, type)',
        'GET /api/reports/trend': 'Monthly trend',
        'GET /api/reports/daily': 'Daily spending (query: period)',
        'GET /api/reports/top-expenses': 'Top expense categories (query: period)'
      },
      ai: {
        'GET /api/ai/status': 'Check AI status',
        'POST /api/ai/chat': 'Chat with AI advisor (body: message)',
        'GET /api/ai/chat/history': 'Get chat history',
        'DELETE /api/ai/chat/history': 'Clear chat history',
        'GET /api/ai/insights': 'Get AI financial insights',
        'GET /api/ai/anomalies': 'Detect spending anomalies'
      }
    }
  });
});

// Initialize and start server
async function start() {
  console.log('');
  console.log('╔══════════════════════════════════════════╗');
  console.log('║  🤖 AI Finance Manager                  ║');
  console.log('║  Personal Finance with AI Power          ║');
  console.log('╚══════════════════════════════════════════╝');
  console.log('');

  // Initialize database (async for sql.js)
  await initDatabase();

  // Register API routes AFTER database is ready
  const transactionRoutes = require('./src/routes/transactions');
  const budgetRoutes = require('./src/routes/budget');
  const reportRoutes = require('./src/routes/reports');
  const aiRoutes = require('./src/routes/ai');

  app.use('/api/transactions', transactionRoutes);
  app.use('/api/budgets', budgetRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/ai', aiRoutes);

  // Catch-all route - serve index.html (AFTER API routes)
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
  });

  // Initialize AI
  initAI();

  // Start server
  app.listen(PORT, () => {
    console.log('');
    console.log(`🚀 Server running at http://localhost:${PORT}`);
    console.log(`📊 Dashboard: http://localhost:${PORT}`);
    console.log(`📡 API docs: http://localhost:${PORT}/api`);
    console.log('');
  });
}

start().catch(console.error);
