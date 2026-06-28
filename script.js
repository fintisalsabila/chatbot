// Konfigurasi API
const API_CONFIG = {
    gemini: {
        url: '',
        key: '',
        fallbackUrl: '',
        isAvailable: true,
        label: 'Gemini'
    },
    deepseek: {
        url: 'https://api.deepseek.com/v1/chat/completions',
        key: '',
        isAvailable: false,
        label: 'DeepSeek',
        requiredKey: 'YOUR_DEEPSEEK_API_KEY'
    },
    openai: {
        url: 'https://api.openai.com/v1/chat/completions',
        key: '', 
        isAvailable: false, 
        label: 'OpenAI',
        requiredKey: 'YOUR_OPENAI_API_KEY'
    },
    ollama: {
        url: 'http://localhost:11434/api/generate',
        key: '',
        isAvailable: false, 
        label: 'Ollama',
        requiredKey: ''
    }
};

// State
let currentModel = 'gemini';
let isProcessing = false;
let retryCount = 0;
const MAX_RETRIES = 3;

// DOM Elements
const chatMessages = document.getElementById('chatMessages');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearChat');
const modelSelect = document.getElementById('modelSelect');
const charCount = document.getElementById('charCount');
const statusElement = document.getElementById('status');

// Inisialisasi
document.addEventListener('DOMContentLoaded', () => {
    // Auto-resize textarea
    userInput.addEventListener('input', autoResize);
    userInput.addEventListener('input', updateCharCount);
    
    // Event listeners
    sendBtn.addEventListener('click', handleSend);
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });
    clearBtn.addEventListener('click', clearChat);
    modelSelect.addEventListener('change', (e) => {
        const selectedValue = e.target.value;
        currentModel = selectedValue;
        retryCount = 0;
        
        // Cek ketersediaan model
        const config = API_CONFIG[selectedValue];
        if (config && !config.isAvailable) {
            const unavailableMessage = getUnavailableMessage(selectedValue);
            updateStatus('info', '⏳ Model belum tersedia');
            addSystemMessage(unavailableMessage);
        } else {
            updateStatus('online');
            addSystemMessage(`🔄 Model diubah ke ${e.target.options[e.target.selectedIndex].text}`);
        }
    });

    // Focus input
    userInput.focus();
    
    // Cek status awal model
    checkModelAvailability();
});

// Cek ketersediaan model
function checkModelAvailability() {
    const config = API_CONFIG[currentModel];
    if (config && !config.isAvailable) {
        const message = getUnavailableMessage(currentModel);
        addSystemMessage(message);
    }
}

// Dapatkan pesan "belum tersedia" sesuai model
function getUnavailableMessage(model) {
    const messages = {
        deepseek: `
🔍 **DeepSeek - Belum Tersedia**

Untuk mengaktifkan DeepSeek:

1. Daftar di https://platform.deepseek.com
2. Dapatkan API Key gratis
3. Masukkan API Key di file \`script.js\`:
   \`\`\`javascript
   deepseek: {
       key: 'YOUR_DEEPSEEK_API_KEY', // Ganti dengan API key Anda
       isAvailable: true
   }
   \`\`\`
4. Refresh halaman

✨ **Keunggulan DeepSeek:**
- Gratis dengan kuota besar
- Performa cepat
- Support bahasa Indonesia baik
        `,
        openai: `
💬 **OpenAI - Belum Tersedia**

Untuk mengaktifkan OpenAI:

1. Daftar di https://platform.openai.com
2. Tambahkan metode pembayaran (minimal $5)
3. Dapatkan API Key
4. Masukkan API Key di file \`script.js\`:
   \`\`\`javascript
   openai: {
       key: 'YOUR_OPENAI_API_KEY', // Ganti dengan API key Anda
       isAvailable: true
   }
   \`\`\`
5. Refresh halaman

⚠️ **Catatan:**
- OpenAI berbayar (pay-per-use)
- Harga: ~$0.002 per 1000 token
- Kuota gratis awal sudah tidak tersedia
        `,
        ollama: `
🖥️ **Ollama - Belum Tersedia**

Untuk mengaktifkan Ollama (Lokal & GRATIS):

1. Install Ollama: https://ollama.ai
2. Jalankan di terminal:
   \`\`\`bash
   # Download model
   ollama pull llama2
   
   # Jalankan server
   ollama serve
   \`\`\`
3. Aktifkan di kode:
   \`\`\`javascript
   ollama: {
       isAvailable: true
   }
   \`\`\`
4. Refresh halaman

✅ **Keunggulan Ollama:**
- 100% GRATIS
- Private & offline
- Banyak pilihan model
        `
    };
    
    return messages[model] || `⚠️ **Model ${model} belum tersedia**\n\nSilakan pilih model lain yang tersedia.`;
}

// Fungsi Auto-resize Textarea
function autoResize() {
    this.style.height = 'auto';
    this.style.height = this.scrollHeight + 'px';
}

// Update Character Count
function updateCharCount() {
    const count = this.value.length;
    charCount.textContent = `${count}/2000`;
    if (count >= 2000) {
        charCount.style.color = '#e74c3c';
    } else {
        charCount.style.color = '#888';
    }
}

// Update Status
function updateStatus(state, message = '') {
    const statusMap = {
        'online': '🟢 Online',
        'processing': '🔄 Memproses...',
        'error': '🔴 Error',
        'retry': '⏳ Mencoba ulang...',
        'info': 'ℹ️ Info'
    };
    statusElement.textContent = message || statusMap[state] || statusMap.online;
}

// Tambah Pesan Sistem
function addSystemMessage(text) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot';
    messageDiv.innerHTML = `
        <div class="message-content">
            <span class="avatar">ℹ️</span>
            <div class="message-bubble">
                <p style="white-space: pre-line;">${text}</p>
                <span class="timestamp">${getTime()}</span>
            </div>
        </div>
    `;
    chatMessages.appendChild(messageDiv);
    scrollToBottom();
}

// Tambah Pesan
function addMessage(text, sender = 'user') {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    const avatar = sender === 'user' ? '👤' : '🤖';
    
    messageDiv.innerHTML = `
        <div class="message-content">
            <span class="avatar">${avatar}</span>
            <div class="message-bubble">
                <p style="white-space: pre-line;">${text}</p>
                <span class="timestamp">${getTime()}</span>
            </div>
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    scrollToBottom();
}

// Tampilkan Typing Indicator
function showTyping() {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'typing-indicator active';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = `
        <div class="typing-dots">
            <span></span>
            <span></span>
            <span></span>
        </div>
    `;
    chatMessages.appendChild(typingDiv);
    scrollToBottom();
}

function hideTyping() {
    const typing = document.getElementById('typingIndicator');
    if (typing) typing.remove();
}

// Scroll ke Bawah
function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Dapatkan Waktu
function getTime() {
    const now = new Date();
    return now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

// Bersihkan Chat
function clearChat() {
    if (confirm('Hapus semua percakapan?')) {
        chatMessages.innerHTML = '';
        addMessage('Halo! Saya adalah asisten AI. Silakan tanyakan apa saja! 😊', 'bot');
        userInput.value = '';
        userInput.style.height = 'auto';
        charCount.textContent = '0/2000';
        retryCount = 0;
        
        // Tampilkan status model
        checkModelAvailability();
    }
}

// Handle Send
async function handleSend() {
    const message = userInput.value.trim();
    
    if (!message || isProcessing) return;
    if (message.length > 2000) {
        alert('Pesan terlalu panjang! Maksimal 2000 karakter.');
        return;
    }
    
    // Cek ketersediaan model
    const config = API_CONFIG[currentModel];
    if (!config || !config.isAvailable) {
        const unavailableMessage = getUnavailableMessage(currentModel);
        addSystemMessage(unavailableMessage);
        return;
    }
    
    // Tampilkan pesan user
    addMessage(message, 'user');
    userInput.value = '';
    userInput.style.height = 'auto';
    charCount.textContent = '0/2000';
    
    // Proses
    isProcessing = true;
    sendBtn.disabled = true;
    updateStatus('processing');
    showTyping();
    retryCount = 0;
    
    try {
        const response = await sendToAIWithRetry(message);
        hideTyping();
        addMessage(response, 'bot');
        updateStatus('online');
    } catch (error) {
        hideTyping();
        const errorMessage = handleErrorMessage(error);
        addMessage(errorMessage, 'bot');
        updateStatus('error');
        console.error('Error:', error);
    } finally {
        isProcessing = false;
        sendBtn.disabled = false;
        userInput.focus();
    }
}

// Send to AI with Retry Logic
async function sendToAIWithRetry(message) {
    try {
        return await sendToAI(message);
    } catch (error) {
        // Check if it's a 503 error
        if (error.message.includes('503') || error.message.includes('high demand')) {
            if (retryCount < MAX_RETRIES) {
                retryCount++;
                updateStatus('retry', `⏳ Model sedang sibuk. Mencoba ulang (${retryCount}/${MAX_RETRIES})...`);
                
                // Wait with exponential backoff
                const delay = 2000 * Math.pow(2, retryCount - 1);
                await new Promise(resolve => setTimeout(resolve, delay));
                
                // Try again
                return await sendToAIWithRetry(message);
            } else {
                throw new Error('Model Gemini sedang sangat sibuk. Silakan coba lagi nanti atau gunakan model lain.');
            }
        } else if (error.message.includes('429')) {
            throw new Error('⚠️ Batas kuota API telah tercapai. Silakan tunggu beberapa saat atau gunakan model lain.');
        } else {
            throw error;
        }
    }
}

// Kirim ke AI
async function sendToAI(message) {
    const config = API_CONFIG[currentModel];
    
    if (!config) {
        throw new Error('Model tidak ditemukan');
    }
    
    if (!config.isAvailable) {
        throw new Error(`Model ${currentModel} belum tersedia. Silakan pilih model lain.`);
    }
    
    // Cek API key untuk model yang memerlukan
    if (currentModel !== 'ollama' && !config.key) {
        throw new Error(`⚠️ API Key untuk ${config.label} belum diatur. Silakan tambahkan di file script.js`);
    }
    
    let url = config.url;
    let headers = {};
    let body = {};
    
    // Konfigurasi berdasarkan model
    switch (currentModel) {
        case 'gemini':
            headers = {
                'Content-Type': 'application/json',
            };
            url += `?key=${config.key}`;
            body = {
                contents: [{
                    parts: [{ text: message }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 800,
                }
            };
            break;
            
        case 'deepseek':
        case 'openai':
            headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.key}`
            };
            body = {
                model: currentModel === 'deepseek' ? 'deepseek-chat' : 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: message }],
                temperature: 0.7,
                max_tokens: 800
            };
            break;
            
        case 'ollama':
            headers = {
                'Content-Type': 'application/json',
            };
            body = {
                model: 'llama2',
                prompt: message,
                stream: false,
                options: {
                    temperature: 0.7
                }
            };
            break;
            
        default:
            throw new Error('Model tidak didukung');
    }
    
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(body)
        });
        
        // Handle specific HTTP errors
        if (response.status === 503) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`503: ${errorData.error?.message || 'Model sedang sibuk'}`);
        }
        
        if (response.status === 429) {
            throw new Error('429: Kuota API habis');
        }
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(`HTTP ${response.status}: ${JSON.stringify(errorData)}`);
        }
        
        const data = await response.json();
        
        // Parse response berdasarkan model
        switch (currentModel) {
            case 'gemini':
                return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Maaf, tidak ada respons.';
            case 'deepseek':
            case 'openai':
                return data.choices?.[0]?.message?.content || 'Maaf, tidak ada respons.';
            case 'ollama':
                return data.response || 'Maaf, tidak ada respons.';
            default:
                return 'Maaf, format respons tidak dikenali.';
        }
    } catch (error) {
        throw new Error(`Gagal terhubung ke API: ${error.message}`);
    }
}

// Handle Error Messages
function handleErrorMessage(error) {
    const message = error.message;
    
    if (message.includes('503') || message.includes('high demand')) {
        return `😅 **Model Gemini sedang sibuk!** 
        
💡 **Solusi:**
1. Tunggu beberapa menit dan coba lagi
2. Ganti ke model lain (DeepSeek, Ollama, dll)
3. Coba gunakan model fallback di pengaturan

${retryCount >= MAX_RETRIES ? '⚠️ Sudah mencoba 3 kali. Silakan ganti model atau coba nanti.' : ''}`;
    }
    
    if (message.includes('429')) {
        return `⚠️ **Batas kuota API tercapai!**
        
💡 **Solusi:**
1. Tunggu beberapa saat (biasanya 1-5 menit)
2. Ganti ke model lain
3. Coba gunakan Ollama (lokal & gratis)`;
    }
    
    if (message.includes('API Key')) {
        return `🔑 **API Key tidak valid atau belum diatur!**
        
💡 **Solusi:**
1. Periksa API Key di file script.js
2. Pastikan API Key aktif di Google AI Studio
3. Generate ulang API Key jika perlu`;
    }
    
    // Default error
    return `❌ **Terjadi kesalahan:** ${message}
    
💡 **Tips:**
1. Coba refresh halaman
2. Ganti ke model lain
3. Periksa koneksi internet`;
}

// Keyboard shortcut: Ctrl+Enter untuk send
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleSend();
    }
});