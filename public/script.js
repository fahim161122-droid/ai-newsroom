let currentCategory = 'TOP';
let currentCountry = 'BD';
let currentArticles = [];
let currentAudioPlayer = null;
let currentSpeakingIndex = null;

// DOM Elements
const newsGrid = document.getElementById('newsGrid');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const countrySelect = document.getElementById('countrySelect');
const navItems = document.querySelectorAll('.nav-item');
const currentCategoryTitle = document.getElementById('currentCategoryTitle');
const currentCategorySubtitle = document.getElementById('currentCategorySubtitle');
const subscribeModal = document.getElementById('subscribeModal');
const tickerTrack = document.getElementById('tickerTrack');
const savedCount = document.getElementById('savedCount');

document.addEventListener('DOMContentLoaded', () => {
  updateSavedBadgeCount();
  loadNews();

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      currentCategory = item.getAttribute('data-category');
      searchInput.value = '';
      stopAudio();

      if (currentCategory === 'SAVED') {
        renderSavedArticles();
      } else {
        currentCategoryTitle.textContent = currentCategory === 'TOP' 
          ? '🔥 Live Breaking Wire' 
          : `${item.textContent} Intelligence Feed`;
        currentCategorySubtitle.textContent = 'Freshest trending headlines, prioritized by urgency and relevance';
        loadNews();
      }
    });
  });

  countrySelect.addEventListener('change', (e) => {
    currentCountry = e.target.value;
    stopAudio();
    if (currentCategory === 'SAVED') {
      renderSavedArticles();
    } else {
      loadNews();
    }
  });

  searchBtn.addEventListener('click', () => {
    const query = searchInput.value.trim();
    if (query) {
      stopAudio();
      loadNews(query);
    }
  });

  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const query = searchInput.value.trim();
      if (query) {
        stopAudio();
        loadNews(query);
      }
    }
  });
});

function refreshCurrentView() {
  stopAudio();
  if (currentCategory === 'SAVED') {
    renderSavedArticles();
  } else {
    loadNews();
  }
}

async function loadNews(searchQuery = '') {
  renderSkeletons();
  try {
    let url = `/api/news?category=${currentCategory}&country=${currentCountry}`;
    if (searchQuery) {
      url = `/api/news?search=${encodeURIComponent(searchQuery)}&country=${currentCountry}`;
      currentCategoryTitle.textContent = `Search Results: "${searchQuery}"`;
    }

    const res = await fetch(url);
    const data = await res.json();

    if (data.success && data.data.length > 0) {
      currentArticles = data.data;
      updateTicker(currentArticles);
      renderCards(currentArticles);
    } else {
      currentArticles = [];
      newsGrid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px;">
          <p style="color: #94a3b8; font-size: 18px;">No breaking items found for this selection.</p>
        </div>
      `;
    }
  } catch (error) {
    newsGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; color: #ef4444; padding: 40px;">
        <p>Failed to retrieve live breaking feed. Please try again.</p>
      </div>
    `;
  }
}

function updateTicker(articles) {
  if (!tickerTrack) return;
  const topHeadlines = articles.slice(0, 4).map(a => `• ${escapeHtml(a.title)}`).join(' &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ');
  tickerTrack.innerHTML = `<span class="ticker-item">${topHeadlines}</span>`;
}

function renderCards(articles, isSavedView = false) {
  newsGrid.innerHTML = '';
  const savedBookmarks = getSavedBookmarks();

  articles.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'news-card';

    const badgeClass = item.isBreaking ? 'card-badge breaking' : 'card-badge hot';
    const isBookmarked = savedBookmarks.some(b => b.link === item.link);
    const bookmarkBtnText = isBookmarked ? '★ Saved' : '☆ Save';
    const bookmarkClass = isBookmarked ? 'btn-bookmark saved' : 'btn-bookmark';

    card.innerHTML = `
      <div class="card-img-wrapper">
        <img class="card-img" src="${item.image}" alt="${escapeHtml(item.title)}" loading="lazy">
        <span class="${badgeClass}">${item.category}</span>
      </div>
      <div class="card-body">
        <div class="card-meta">
          <span style="font-weight: 700; color: #f8fafc;">${item.source}</span> • 
          <span class="time-ago">⚡ ${item.timeAgo || 'Recent'}</span>
        </div>
        <h3 class="card-title">${escapeHtml(item.title)}</h3>
        <p class="card-snippet">${escapeHtml(item.snippet)}</p>

        <!-- AI Summary Box -->
        <div class="ai-summary-box" id="ai-box-${index}">
          <h5>⚡ Claude AI Intelligence (${item.languageName || 'Native'})</h5>
          <p class="ai-text" id="ai-text-${index}" style="font-size: 13.5px; line-height: 1.5; margin-bottom: 8px; color: #e2e8f0;"></p>
          <ul id="ai-points-${index}" style="padding-left: 18px; font-size: 12.5px; line-height: 1.6; color: #cbd5e1;"></ul>
        </div>

        <div class="card-actions">
          <button class="btn-ai" id="ai-btn-${index}" onclick="generateAISummary(${index})">
            ✨ AI Summarize
          </button>
          <button class="btn-audio" id="audio-btn-${index}" onclick="toggleAudio(${index})">
            🎧 Listen
          </button>
          <button class="${bookmarkClass}" id="bm-btn-${index}" onclick="toggleBookmark(${index}, ${isSavedView})">
            ${bookmarkBtnText}
          </button>
          <a class="btn-link" href="${item.link}" target="_blank" rel="noopener noreferrer">↗</a>
        </div>
      </div>
    `;
    newsGrid.appendChild(card);
  });
}

// -------------------------------------------------------------
// 🔊 STUDIO NEURAL VOICE PLAYER (Crystal-Clear Native Audio)
// -------------------------------------------------------------
function toggleAudio(index) {
  const item = currentArticles[index];
  if (!item) return;

  const btn = document.getElementById(`audio-btn-${index}`);

  // If already playing this article, stop it
  if (currentSpeakingIndex === index) {
    stopAudio();
    return;
  }

  // Stop any other article currently playing
  stopAudio();

  // Determine what to read: If AI summary exists, read summary; otherwise read title
  const summaryBox = document.getElementById(`ai-box-${index}`);
  let textToRead = item.title;
  if (summaryBox && summaryBox.classList.contains('active')) {
    const summaryText = document.getElementById(`ai-text-${index}`).textContent;
    textToRead = `${item.title}. ${summaryText}`;
  }

  btn.innerHTML = '⏳ Loading...';
  btn.classList.add('speaking');

  // Stream directly from our studio TTS endpoint
  const audioUrl = `/api/news/speak?text=${encodeURIComponent(textToRead)}&lang=${encodeURIComponent(item.languageName || 'English')}`;
  
  currentAudioPlayer = new Audio(audioUrl);
  currentSpeakingIndex = index;

  currentAudioPlayer.onplay = () => {
    btn.innerHTML = '⏹️ Stop';
  };

  currentAudioPlayer.onended = () => {
    stopAudio();
  };

  currentAudioPlayer.onerror = () => {
    stopAudio();
    alert('Audio playback error. Please try again.');
  };

  currentAudioPlayer.play();
}

function stopAudio() {
  if (currentAudioPlayer) {
    currentAudioPlayer.pause();
    currentAudioPlayer.currentTime = 0;
    currentAudioPlayer = null;
  }
  if (currentSpeakingIndex !== null) {
    const oldBtn = document.getElementById(`audio-btn-${currentSpeakingIndex}`);
    if (oldBtn) {
      oldBtn.innerHTML = '🎧 Listen';
      oldBtn.classList.remove('speaking');
    }
  }
  currentSpeakingIndex = null;
}

// -------------------------------------------------------------
// 🔖 BOOKMARKS ENGINE
// -------------------------------------------------------------
function getSavedBookmarks() {
  try {
    return JSON.parse(localStorage.getItem('ai_newsroom_bookmarks') || '[]');
  } catch (e) {
    return [];
  }
}

function updateSavedBadgeCount() {
  const count = getSavedBookmarks().length;
  if (savedCount) savedCount.textContent = count;
}

function toggleBookmark(index, isSavedView = false) {
  const item = currentArticles[index];
  if (!item) return;

  let bookmarks = getSavedBookmarks();
  const existingIdx = bookmarks.findIndex(b => b.link === item.link);
  const btn = document.getElementById(`bm-btn-${index}`);

  if (existingIdx > -1) {
    bookmarks.splice(existingIdx, 1);
    if (btn) {
      btn.innerHTML = '☆ Save';
      btn.classList.remove('saved');
    }
  } else {
    bookmarks.unshift(item);
    if (btn) {
      btn.innerHTML = '★ Saved';
      btn.classList.add('saved');
    }
  }

  localStorage.setItem('ai_newsroom_bookmarks', JSON.stringify(bookmarks));
  updateSavedBadgeCount();

  if (isSavedView) {
    renderSavedArticles();
  }
}

function renderSavedArticles() {
  currentCategoryTitle.textContent = '🔖 Your Saved Intelligence Library';
  currentCategorySubtitle.textContent = 'Articles bookmarked for offline review, AI briefing, and audio playback';

  const bookmarks = getSavedBookmarks();
  currentArticles = bookmarks;

  if (bookmarks.length === 0) {
    newsGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 80px 20px;">
        <h3 style="font-size: 20px; color: #f8fafc; margin-bottom: 8px;">No Saved Stories Yet</h3>
        <p style="color: #94a3b8; font-size: 14px;">Click the <strong>☆ Save</strong> button on any breaking news card to store it in your library.</p>
      </div>
    `;
    return;
  }

  renderCards(bookmarks, true);
}

// -------------------------------------------------------------
// ✨ AI SUMMARIZER
// -------------------------------------------------------------
async function generateAISummary(index) {
  const item = currentArticles[index];
  if (!item) return;

  const btn = document.getElementById(`ai-btn-${index}`);
  const box = document.getElementById(`ai-box-${index}`);
  const textEl = document.getElementById(`ai-text-${index}`);
  const pointsEl = document.getElementById(`ai-points-${index}`);

  btn.textContent = '🧠 Analyzing...';
  btn.disabled = true;

  try {
    const res = await fetch('/api/news/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        link: item.link,
        title: item.title,
        snippet: item.snippet,
        category: item.category,
        languageName: item.languageName || 'English'
      })
    });

    const result = await res.json();
    if (result.success) {
      const data = result.data;
      textEl.textContent = data.summary;
      pointsEl.innerHTML = (data.keyTakeaways || []).map(p => `<li>${escapeHtml(p)}</li>`).join('');
      box.classList.add('active');
      btn.textContent = '✨ AI Generated';
    } else {
      btn.textContent = '⚠️ Failed';
      btn.disabled = false;
    }
  } catch (err) {
    btn.textContent = '⚠️ Error Summarizing';
    btn.disabled = false;
  }
}

function renderSkeletons() {
  newsGrid.innerHTML = `
    <div class="skeleton-card"></div>
    <div class="skeleton-card"></div>
    <div class="skeleton-card"></div>
  `;
}

function openSubscribeModal() {
  subscribeModal.classList.add('active');
}

function closeSubscribeModal() {
  subscribeModal.classList.remove('active');
}

async function handleSubscribe(event) {
  event.preventDefault();
  const name = document.getElementById('subName').value;
  const email = document.getElementById('subEmail').value;
  const country = document.getElementById('subCountry').value;
  const submitBtn = document.getElementById('subSubmitBtn');

  // Grab only the categories the user checked
  const checkedBoxes = Array.from(document.querySelectorAll('input[name="interest"]:checked')).map(cb => cb.value);

  if (checkedBoxes.length === 0) {
    alert('Please select at least one topic of interest!');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.innerHTML = '⚡ Generating Your AI Briefing...';

  try {
    const res = await fetch('/api/users/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        country,
        categories: checkedBoxes
      })
    });

    const data = await res.json();
    alert(data.message || 'Subscription confirmed!');
    closeSubscribeModal();
  } catch (e) {
    alert('Subscription failed. Please check your internet connection.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Activate & Send My AI Briefing ✉️';
  }
}

function escapeHtml(text) {
  if (!text) return '';
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}