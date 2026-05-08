// ==================== AI CHAT INTERFACE ====================
let chatOpen = false;

function toggleChat() {
  chatOpen = !chatOpen;
  const panel = document.getElementById('chat-panel');
  const btn = document.getElementById('chat-toggle-btn');
  
  if (chatOpen) {
    panel.classList.remove('hidden');
    btn.textContent = '✕';
    document.getElementById('chat-input').focus();
    loadChatHistory();
  } else {
    panel.classList.add('hidden');
    btn.textContent = '💬';
  }
}

async function loadChatHistory() {
  try {
    const res = await fetch('/api/ai/chat/history?limit=30');
    const data = await res.json();
    if (data.success && data.data.length > 0) {
      const container = document.getElementById('chat-messages');
      // Keep welcome message, add history
      let html = `
        <div class="flex gap-2 chat-bubble">
          <div class="w-7 h-7 bg-gradient-to-br from-emerald-400 to-cyan-400 rounded-lg flex items-center justify-center text-xs flex-shrink-0">🤖</div>
          <div class="bg-gray-800 rounded-2xl rounded-tl-md px-4 py-2.5 text-sm max-w-[80%]">
            Halo! 👋 Saya FinanceBot, asisten keuangan pribadi kamu. Tanya apa saja tentang keuanganmu! 😊
          </div>
        </div>
      `;
      data.data.forEach(msg => {
        html += createMessageBubble(msg.role, msg.message);
      });
      container.innerHTML = html;
      scrollChatToBottom();
    }
  } catch (e) {
    console.error('Load chat history error:', e);
  }
}

async function sendChatMessage() {
  const input = document.getElementById('chat-input');
  const message = input.value.trim();
  if (!message) return;

  // Add user message
  appendMessage('user', message);
  input.value = '';
  input.disabled = true;

  // Add loading indicator
  const loadingId = 'loading-' + Date.now();
  const container = document.getElementById('chat-messages');
  container.innerHTML += `
    <div id="${loadingId}" class="flex gap-2 chat-bubble">
      <div class="w-7 h-7 bg-gradient-to-br from-emerald-400 to-cyan-400 rounded-lg flex items-center justify-center text-xs flex-shrink-0">🤖</div>
      <div class="bg-gray-800 rounded-2xl rounded-tl-md px-4 py-2.5 text-sm max-w-[80%]">
        <span class="text-gray-400 loading-dots">Thinking</span>
      </div>
    </div>
  `;
  scrollChatToBottom();

  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    });
    const data = await res.json();

    // Remove loading
    const loadingEl = document.getElementById(loadingId);
    if (loadingEl) loadingEl.remove();

    if (data.success) {
      appendMessage('assistant', data.data.message);
    } else {
      appendMessage('assistant', '❌ Maaf, terjadi kesalahan: ' + (data.error || 'Coba lagi nanti'));
    }
  } catch (error) {
    const loadingEl = document.getElementById(loadingId);
    if (loadingEl) loadingEl.remove();
    appendMessage('assistant', '❌ Koneksi gagal. Pastikan server berjalan dan API key sudah diatur.');
  } finally {
    input.disabled = false;
    input.focus();
  }
}

function appendMessage(role, message) {
  const container = document.getElementById('chat-messages');
  container.innerHTML += createMessageBubble(role, message);
  scrollChatToBottom();
}

function createMessageBubble(role, message) {
  if (role === 'user') {
    return `
      <div class="flex gap-2 justify-end chat-bubble">
        <div class="bg-emerald-600 rounded-2xl rounded-tr-md px-4 py-2.5 text-sm max-w-[80%]">
          ${escapeHtml(message)}
        </div>
      </div>
    `;
  } else {
    const rendered = renderMarkdown(message);
    return `
      <div class="flex gap-2 chat-bubble">
        <div class="w-7 h-7 bg-gradient-to-br from-emerald-400 to-cyan-400 rounded-lg flex items-center justify-center text-xs flex-shrink-0">🤖</div>
        <div class="bg-gray-800 rounded-2xl rounded-tl-md px-4 py-2.5 text-sm max-w-[80%] ai-markdown">
          ${rendered}
        </div>
      </div>
    `;
  }
}

function scrollChatToBottom() {
  const container = document.getElementById('chat-messages');
  setTimeout(() => { container.scrollTop = container.scrollHeight; }, 100);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function clearChatHistory() {
  if (!confirm('Hapus semua riwayat chat?')) return;
  try {
    await fetch('/api/ai/chat/history', { method: 'DELETE' });
    const container = document.getElementById('chat-messages');
    container.innerHTML = `
      <div class="flex gap-2 chat-bubble">
        <div class="w-7 h-7 bg-gradient-to-br from-emerald-400 to-cyan-400 rounded-lg flex items-center justify-center text-xs flex-shrink-0">🤖</div>
        <div class="bg-gray-800 rounded-2xl rounded-tl-md px-4 py-2.5 text-sm max-w-[80%]">
          Halo! 👋 Riwayat chat sudah dihapus. Ada yang bisa saya bantu? 😊
        </div>
      </div>
    `;
    showToast('🗑️', 'Riwayat chat berhasil dihapus');
  } catch (e) {
    showToast('❌', 'Gagal menghapus riwayat');
  }
}
