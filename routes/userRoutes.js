const express = require('express');
const router = express.Router();
const db = require('../database/db');
const emailService = require('../services/emailService');
const newsService = require('../services/newsService');
const aiService = require('../services/aiService');

// POST /api/users/subscribe - Register & Send Personalized Welcome Briefing
router.post('/subscribe', async (req, res) => {
  try {
    const { name, email, country = 'BD', categories = ['TECHNOLOGY', 'BUSINESS'] } = req.body;
    
    if (!email || !name) {
      return res.status(400).json({ success: false, error: 'Name and Email are required' });
    }

    const selectedCategories = Array.isArray(categories) && categories.length > 0 
      ? categories 
      : ['TECHNOLOGY', 'BUSINESS'];

    const categoriesStr = selectedCategories.join(',');

    // 1. Save or Update user in Database
    const existing = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (existing) {
      await db.run(
        'UPDATE users SET name = ?, country = ?, categories = ?, receive_email = 1 WHERE email = ?',
        [name, country, categoriesStr, email]
      );
    } else {
      await db.run(
        'INSERT INTO users (name, email, country, categories, receive_email) VALUES (?, ?, ?, ?, 1)',
        [name, email, country, categoriesStr]
      );
    }

    // 2. Fetch news ONLY for the categories the user picked
    let curatedArticles = [];
    for (const cat of selectedCategories.slice(0, 3)) {
      const newsItems = await newsService.fetchNews({ category: cat, country: country });
      if (newsItems.length > 0) {
        const topStory = newsItems[0];
        // Generate AI Summary in user's country language
        const aiData = await aiService.summarizeArticle(topStory.title, topStory.snippet, topStory.category, topStory.languageName);
        curatedArticles.push({ ...topStory, ...aiData });
      }
    }

    // 3. Dispatch the personalized email
    const emailResult = await emailService.sendPersonalizedDigest(
      email,
      name,
      country,
      selectedCategories,
      curatedArticles
    );

    res.json({
      success: true,
      message: emailResult.simulated 
        ? `Subscribed! (Email simulated because SMTP is not configured in .env)` 
        : `Success! Your personalized AI briefing has been sent to ${email}!`
    });

  } catch (error) {
    console.error('Subscription error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;