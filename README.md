# 🤖 FinanceAI — AI-Powered Personal Finance Manager

<div align="center">

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-AI-4285F4?logo=google&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?logo=sqlite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

**Kelola keuangan pribadi dengan bantuan AI yang cerdas.**

Smart input dengan bahasa natural • Auto-categorization • AI Financial Advisor • Budget Planner • Anomaly Detection

</div>

---

## ✨ Fitur Utama

### 💬 Smart Input (Natural Language)
Ketik transaksi dengan bahasa sehari-hari, AI akan otomatis memahami dan mengkategorikan:
- `"beli makan siang 35rb"` → Pengeluaran: Rp 35.000 (Makanan & Minuman)
- `"gaji bulan ini 5jt"` → Pemasukan: Rp 5.000.000 (Gaji)
- `"bayar listrik 200rb"` → Pengeluaran: Rp 200.000 (Tagihan & Utilitas)

### 📊 Dashboard Interaktif
- Ringkasan saldo, pemasukan, dan pengeluaran
- Pie chart pengeluaran per kategori
- Bar chart trend bulanan (pemasukan vs pengeluaran)
- Daftar transaksi terbaru

### 🤖 AI Financial Advisor (Chat)
- Chat langsung dengan AI tentang keuangan Anda
- AI memiliki akses ke data keuangan real-time Anda
- Saran penghematan, analisis pola, dan tips finansial

### 🎯 Budget Planner
- Set budget per kategori (bulanan/mingguan/tahunan)
- Progress bar visual
- Alert otomatis ketika mendekati/melebihi budget
- AI budget recommendation berdasarkan histori pengeluaran

### 🧠 AI Insights
- Analisis mendalam pola pengeluaran
- Prediksi pengeluaran bulan depan
- Saran penghematan yang dipersonalisasi
- Deteksi anomali (pengeluaran tidak biasa)

### 🎨 UI Modern
- Dark mode dengan gradient design
- Fully responsive (Desktop & Mobile)
- Smooth animations & transitions
- Chat widget floating

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) v18 atau lebih baru
- [Google AI API Key](https://aistudio.google.com/apikey) (gratis)

### Instalasi

```bash
# 1. Clone repository
git clone https://github.com/adhityanaufal26/bot-manage-money.git
cd bot-manage-money

# 2. Install dependencies
npm install

# 3. Setup environment
cp .env.example .env

# 4. Edit .env dan masukkan Google Gemini API key
# GEMINI_API_KEY=your_api_key_here

# 5. Jalankan server
npm start

# 6. Buka di browser
# http://localhost:3000
```

### Mendapatkan API Key (Gratis)
1. Buka [Google AI Studio](https://aistudio.google.com/apikey)
2. Login dengan akun Google
3. Klik "Create API Key"
4. Copy API key dan paste ke file `.env`

---

## 📁 Struktur Project

```
├── README.md                 # Dokumentasi
├── package.json              # Dependencies & scripts
├── .env.example              # Template environment variables
├── .gitignore                # Git ignore rules
├── server.js                 # Entry point - Express server
├── src/
│   ├── models/
│   │   └── database.js       # SQLite database & queries
│   ├── services/
│   │   └── aiService.js      # Google Gemini AI integration
│   ├── routes/
│   │   ├── transactions.js   # CRUD transaksi + smart input
│   │   ├── budget.js         # Budget management
│   │   ├── reports.js        # Summary & analytics
│   │   └── ai.js             # AI chat, insights, anomaly
│   └── utils/
│       └── categories.js     # Category definitions & icons
├── public/
│   ├── index.html            # Main dashboard UI
│   ├── css/
│   │   └── style.css         # Custom styles
│   └── js/
│       ├── app.js            # Main app logic
│       ├── charts.js         # Chart.js integration
│       └── ai-chat.js        # AI chat widget
└── data/
    └── finance.db            # SQLite database (auto-created)
```

---

## 🔌 API Endpoints

### Transaksi
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| `GET` | `/api/transactions` | List semua transaksi |
| `POST` | `/api/transactions` | Tambah transaksi manual |
| `POST` | `/api/transactions/smart` | Smart input (natural language) |
| `DELETE` | `/api/transactions/:id` | Hapus transaksi |

### Budget
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| `GET` | `/api/budgets` | List budget dengan status |
| `POST` | `/api/budgets` | Set/update budget |
| `GET` | `/api/budgets/alerts` | Cek budget alerts |
| `GET` | `/api/budgets/recommend` | AI budget recommendation |

### Reports
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| `GET` | `/api/reports/summary` | Ringkasan keuangan |
| `GET` | `/api/reports/categories` | Breakdown per kategori |
| `GET` | `/api/reports/trend` | Trend bulanan |

### AI
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| `GET` | `/api/ai/status` | Cek status AI |
| `POST` | `/api/ai/chat` | Chat dengan AI |
| `GET` | `/api/ai/chat/history` | Riwayat chat |
| `DELETE` | `/api/ai/chat/history` | Hapus riwayat |
| `GET` | `/api/ai/insights` | AI financial insights |
| `GET` | `/api/ai/anomalies` | Deteksi anomali |

---

## 🧰 Tech Stack

| Komponen | Teknologi |
|----------|-----------|
| **Runtime** | Node.js |
| **Framework** | Express.js |
| **Database** | SQLite (better-sqlite3) |
| **AI** | Google Gemini 2.0 Flash |
| **Frontend** | Vanilla HTML/CSS/JS |
| **Styling** | Tailwind CSS (CDN) |
| **Charts** | Chart.js |
| **UUID** | uuid |

---

## ⚙️ Environment Variables

| Variable | Deskripsi | Default |
|----------|-----------|---------|
| `PORT` | Port server | `3000` |
| `GEMINI_API_KEY` | Google Gemini API key | - |
| `GEMINI_MODEL` | Model Gemini | `gemini-2.0-flash` |
| `DB_PATH` | Path database SQLite | `./data/finance.db` |

---

## 📸 Screenshots

### Dashboard
> Dark mode dashboard dengan ringkasan keuangan, chart interaktif, dan smart input

### AI Chat
> Chat widget floating untuk konsultasi keuangan dengan AI

### Budget Planner
> Set budget per kategori dengan progress bar dan AI recommendation

---

## 🤝 Contributing

Contributions welcome! Silakan buat Pull Request atau Issue.

1. Fork repository
2. Buat branch fitur (`git checkout -b feature/fitur-baru`)
3. Commit perubahan (`git commit -m 'Tambah fitur baru'`)
4. Push ke branch (`git push origin feature/fitur-baru`)
5. Buat Pull Request

---

## 📄 License

MIT License — bebas digunakan untuk personal maupun komersial.

---

<div align="center">
  <p>Made with ❤️ by <a href="https://github.com/adhityanaufal26">Adhitya Naufal</a></p>
</div>
