const express = require('express');
const router = express.Router();
const newsService = require('../services/newsService');
const aiService = require('../services/aiService');
const db = require('../database/db');

// Map languages to Google Neural Voice locale codes
const LANG_CODES = {
  Bengali: 'bn',
  Urdu: 'ur',
  Arabic: 'ar',
  Hindi: 'hi',
  German: 'de',
  French: 'fr',
  Spanish: 'es',
  English: 'en'
};

// GET /api/news - Fetch categorized/searched news
router.get('/', async (req, res) => {
  try {
    const { category = 'TOP', country = 'BD', search = '' } = req.query;
    const articles = await newsService.fetchNews({ category, country, search });
    res.json({ success: true, count: articles.length, data: articles });
  } catch (error) {
    console.error('Error fetching news:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/news/speak - Studio-Quality Human Voice Stream (Native Pronunciation)
router.get('/speak', async (req, res) => {
  try {
    const { text, lang = 'Bengali' } = req.query;
    if (!text) {
      return res.status(400).send('Text is required');
    }

    // Clean text and take the first 200 characters for optimal natural flow
    const cleanText = text
      .replace(/[^\w\s\u0980-\u09FF\u0600-\u06FF]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 190);

    const langCode = LANG_CODES[lang] || 'en';

    // Connect to Google Studio Neural Audio Stream
    const googleTtsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${langCode}&client=tw-ob&q=${encodeURIComponent(cleanText)}`;

    const audioRes = await fetch(googleTtsUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    if (!audioRes.ok) {
      return res.status(500).send('Audio generation failed');
    }

    res.set({
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=86400'
    });

    // Pipe MP3 audio stream straight to browser
    const arrayBuffer = await audioRes.arrayBuffer();
    res.send(Buffer.from(arrayBuffer));
  } catch (error) {
    console.error('TTS error:', error.message);
    res.status(500).send('TTS processing error');
  }
});

// POST /api/news/summarize - Summarize specific article in native language
router.post('/summarize', async (req, res) => {
  try {
    const { link, title, snippet, category, languageName = 'English' } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, error: 'Title is required' });
    }

    if (link) {
      const cached = await db.get('SELECT * FROM cached_summaries WHERE article_link = ?', [link]);
      if (cached) {
        return res.json({
          success: true,
          cached: true,
          data: {
            smartHeadline: cached.headline,
            summary: cached.summary,
            keyTakeaways: JSON.parse(cached.key_points || '[]')
          }
        });
      }
    }

    const aiResult = await aiService.summarizeArticle(title, snippet, category, languageName);

    if (link) {
      await db.run(
        'INSERT OR REPLACE INTO cached_summaries (article_link, headline, summary, key_points) VALUES (?, ?, ?, ?)',
        [link, aiResult.smartHeadline, aiResult.summary, JSON.stringify(aiResult.keyTakeaways)]
      );
    }

    res.json({ success: true, cached: false, data: aiResult });
  } catch (error) {
    console.error('Error during AI summarization:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;