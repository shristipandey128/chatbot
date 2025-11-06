// public/chatbot.js — REPLACE your existing file with this

// DOM elements (safe selects)
const openBtn = document.getElementById('openBtn');
const chatWidget = document.getElementById('chatWidget');
const closeBtn = document.getElementById('closeBtn');
const logoutBtn = document.getElementById('logoutBtn'); 
const messages = document.getElementById('messages');
const sendBtn = document.getElementById('sendBtn');
const questionInput = document.getElementById('questionInput');
const welcomeEl = document.getElementById('welcome');

// Load user from localStorage
const user = JSON.parse(localStorage.getItem('careerUser') || '{}');
if (user && user.name && welcomeEl) {
  welcomeEl.innerText = `Hi ${user.name}!`;
}

// Widget controls
function openWidget(prefill) {
  chatWidget.classList.remove('closed');
  openBtn.style.display = 'none';
  if (prefill) {
    questionInput.value = prefill;
    questionInput.focus();
  } else {
    questionInput.focus();
  }
}

function closeWidget() {
  chatWidget.classList.add('closed');
  openBtn.style.display = 'block';
}

openBtn.addEventListener('click', () => openWidget());
closeBtn.addEventListener('click', closeWidget);

// Message helper
function addMessage(text, from = 'bot') {
  const div = document.createElement('div');
  div.className = 'msg ' + (from === 'user' ? 'user' : 'bot');
  div.innerText = text;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

// Wire send actions
sendBtn.addEventListener('click', sendQuestion);
questionInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendQuestion(); });

// Main send function (sends { message, user } to /chat)
async function sendQuestion() {
  const q = questionInput.value.trim();
  if (!q) return;
  addMessage(q, 'user');
  questionInput.value = '';

  // Create a single thinking node and keep a ref for removal
  const thinkingNode = document.createElement('div');
  thinkingNode.className = 'msg bot';
  thinkingNode.innerText = 'Thinking...';
  messages.appendChild(thinkingNode);
  messages.scrollTop = messages.scrollHeight;

  try {
    const resp = await fetch('/chat', {               // <-- changed to /chat
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: q, user })      // <-- changed to message
    });

    // Remove thinking node
    thinkingNode.remove();

    if (!resp.ok) {
      const text = await resp.text().catch(() => null);
      console.error('Server error', resp.status, text);
      addMessage('Server error. Try again.', 'bot');
      return;
    }

    const data = await resp.json();
    if (data.error) {
      console.error('API returned error:', data);
      addMessage('Error: ' + (data.error || 'Unknown'), 'bot');
    } else {
      addMessage(data.response, 'bot');
    }
  } catch (err) {
    // remove thinking and show network error
    thinkingNode.remove();
    console.error('Network/fetch error:', err);
    addMessage('Network error. Try again.', 'bot');
  }
}

// Predefined prompt buttons (open and prefill)
document.querySelectorAll('.prompt').forEach(btn => {
  btn.addEventListener('click', () => {
    openWidget(btn.innerText);
  });
});

// Require signup: if no user, redirect to signup
if (!user || !user.name) {
  setTimeout(() => {
    window.location.href = '/login.html';
  }, 300);
}

// ✅ Logout button
logoutBtn.addEventListener('click', () => {
  if (confirm('Are you sure you want to logout?')) {
    localStorage.removeItem('careerUser');
    window.location.href = '/login.html';  // 🔁 Redirect to login instead of signup
  }
});
