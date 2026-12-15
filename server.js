require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');

const newsRoutes = require('./routes/newsRoutes');
const userRoutes = require('./routes/userRoutes');
const db = require('./database/db');
const newsService = require('./services/newsService');
const aiService = require('./services/aiService');
const emailService = require('./services/emailService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/news', newsRoutes);
app.use('/api/users', userRoutes);

// SPA Fallback to index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// =======================================================
// 🔴 CONTINUOUS BREAKING & HOT NEWS WATCHER (Runs every 20 mins)
// =======================================================
cron.schedule('*/20 * * * *', async () => {
  console.log('🔍 Scanning global feeds for breaking news alerts...');
  try {
    const users = await db.getAllUsers();
    if (users.length === 0) return;

    for (const user of users) {
      for (const cat of user.categories) {
        try {
          const newsList = await newsService.getTopNews(user.country, cat);
          // Find breaking stories
          const breakingStories = newsList.filter(n => n.isBreaking);

          for (const story of breakingStories.slice(0, 1)) {
            const storyId = story.link || story.title;
            const alreadySent = await db.hasAlertBeenSent(user.email, storyId);

            if (!alreadySent) {
              console.log(`🚨 Disagreeing news broke in ${cat}: "${story.title}" for ${user.email}`);
              // Generate summary for breaking alert
              story.summary = await aiService.summarizeArticle(story.title, story.snippet, user.country);
              // Send breaking alert email
              await emailService.sendBreakingAlertEmail(user, story, cat);
              // Record so we never send this story again
              await db.recordSentAlert(user.email, storyId);
            }
          }
        } catch (catErr) {
          console.warn(`Watch scanner note for ${cat}:`, catErr.message);
        }
      }
    }
  } catch (err) {
    console.error('Breaking News Watcher error:', err.message);
  }
});

// =======================================================
// 📅 DAILY 8:00 AM AI DIGEST SCHEDULER
// =======================================================
cron.schedule('0 8 * * *', async () => {
  console.log('⏰ Running daily 8:00 AM AI Digest dispatch...');
  try {
    const users = await db.getAllUsers();
    console.log(`👥 Found ${users.length} active subscriber(s).`);

    for (const user of users) {
      const categorizedNews = {};
      for (const cat of user.categories) {
        try {
          const items = await newsService.getTopNews(user.country, cat);
          const topItems = items.slice(0, 2);

          for (const item of topItems) {
            item.summary = await aiService.summarizeArticle(item.title, item.snippet, user.country);
          }
          categorizedNews[cat] = topItems;
        } catch (err) {
          console.error(`Error gathering ${cat} for ${user.email}:`, err.message);
        }
      }

      await emailService.sendDigestEmail(user, categorizedNews);
    }
  } catch (err) {
    console.error('Daily cron schedule error:', err.message);
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`🚀 AI Newsroom Live at http://localhost:${PORT}`);
  console.log(`🚨 Continuous Breaking News Watcher: Active`);
  console.log(`📅 Daily 8:00 AM AI Digest Schedule: Active`);
  console.log(`=========================================`);
});