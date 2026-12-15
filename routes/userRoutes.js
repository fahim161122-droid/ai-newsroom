const express = require('express');
const router = express.Router();
const db = require('../database/db');
const newsService = require('../services/newsService');
const aiService = require('../services/aiService');
const emailService = require('../services/emailService');

/**
 * POST /api/users/subscribe
 * Register subscriber for continuous breaking news and daily digests
 */
router.post('/subscribe', async (req, res) => {
  const { name, email, country, categories } = req.body;

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'A valid email address is required.' });
  }

  const chosenCategories = (Array.isArray(categories) && categories.length > 0)
    ? categories
    : ['technology', 'business', 'world'];

  const subscriberCountry = country || 'US';
  const subscriberName = name || 'Reader';

  try {
    // 1. Save subscriber in database immediately
    await db.saveUser({
      name: subscriberName,
      email: email.trim().toLowerCase(),
      country: subscriberCountry,
      categories: chosenCategories
    });

    // 2. Respond to the website in 0.5s! (No waiting / no timeout)
    res.json({
      success: true,
      message: 'Subscribed successfully! You will receive continuous breaking alerts and digests.'
    });

    // 3. Send welcome briefing in background
    (async () => {
      try {
        console.log(`📬 Preparing initial briefing for ${email}...`);
        const categorizedNews = {};

        for (const cat of chosenCategories.slice(0, 3)) {
          const items = await newsService.getTopNews(subscriberCountry, cat);
          const topItems = items.slice(0, 2);

          for (const item of topItems) {
            try {
              item.summary = await aiService.summarizeArticle(item.title, item.snippet, subscriberCountry);
            } catch (sumErr) {
              console.warn('AI summary note:', sumErr.message);
            }
          }
          categorizedNews[cat] = topItems;
        }

        await emailService.sendDigestEmail(
          { name: subscriberName, email, country: subscriberCountry, categories: chosenCategories },
          categorizedNews
        );
      } catch (bgError) {
        console.error('Background welcome digest note:', bgError.message);
      }
    })();

  } catch (err) {
    console.error('Subscription DB error:', err.message);
    res.status(500).json({ error: 'Failed to save subscription. Please try again.' });
  }
});

/**
 * GET /api/users/unsubscribe?email=...
 * 1-Click Unsubscribe from all alerts
 */
router.get('/unsubscribe', async (req, res) => {
  const { email } = req.query;

  if (!email) {
    return res.status(400).send('Email parameter is missing.');
  }

  try {
    await db.removeUser(email);
    console.log(`👋 User successfully unsubscribed: ${email}`);

    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Unsubscribed | AI Newsroom</title>
        <style>
          body {
            margin: 0;
            padding: 20px;
            background: #070a13;
            color: #f1f5f9;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            box-sizing: border-box;
          }
          .card {
            background: #0c1222;
            border: 1px solid #1e293b;
            border-radius: 16px;
            padding: 40px 30px;
            max-width: 440px;
            text-align: center;
            box-shadow: 0 20px 40px rgba(0,0,0,0.5);
          }
          .icon { font-size: 48px; margin-bottom: 16px; }
          h1 { font-size: 22px; margin: 0 0 12px 0; color: #f8fafc; }
          p { color: #94a3b8; font-size: 14px; line-height: 1.6; margin: 0 0 24px 0; }
          .email-tag { color: #38bdf8; font-weight: 600; word-break: break-all; }
          .btn {
            display: inline-block;
            background: #38bdf8;
            color: #070a13;
            text-decoration: none;
            font-weight: 700;
            padding: 12px 24px;
            border-radius: 10px;
            font-size: 14px;
            transition: 0.2s;
          }
          .btn:hover { background: #7dd3fc; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="icon">👋</div>
          <h1>You Have Been Unsubscribed</h1>
          <p>The email address <span class="email-tag">${email}</span> has been permanently removed from our active alerts and digests. You will no longer receive emails from us.</p>
          <a href="/" class="btn">Return to Newsroom</a>
        </div>
      </body>
      </html>
    `);
  } catch (err) {
    console.error('Unsubscribe error:', err.message);
    res.status(500).send('Failed to unsubscribe. Please contact support.');
  }
});

module.exports = router;