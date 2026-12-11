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

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/news', newsRoutes);
app.use('/api/users', userRoutes);

// -------------------------------------------------------------
// ⏰ AUTOMATIC DAILY DIGEST DISPATCHER
// Runs automatically every day at 8:00 AM ('0 8 * * *')
// -------------------------------------------------------------
cron.schedule('0 8 * * *', async () => {
  console.log('⏰ [8:00 AM] Running Daily AI Digest Dispatcher...');
  try {
    const users = await db.all('SELECT * FROM users WHERE receive_email = 1');
    for (const user of users) {
      const userCategories = user.categories ? user.categories.split(',') : ['TECHNOLOGY', 'BUSINESS'];
      
      let curatedArticles = [];
      for (const cat of userCategories.slice(0, 3)) {
        const items = await newsService.fetchNews({ category: cat, country: user.country || 'BD' });
        if (items.length > 0) {
          const topItem = items[0];
          const aiData = await aiService.summarizeArticle(topItem.title, topItem.snippet, topItem.category, topItem.languageName);
          curatedArticles.push({ ...topItem, ...aiData });
        }
      }

      if (curatedArticles.length > 0) {
        await emailService.sendPersonalizedDigest(user.email, user.name, user.country, userCategories, curatedArticles);
        console.log(` Daily digest delivered to ${user.email}`);
      }
    }
  } catch (err) {
    console.error('Error during scheduled digest dispatch:', err.message);
  }
});

// Root Fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`🚀 AI Newsroom Live at http://localhost:${PORT}`);
  console.log(`⏰ Daily 8:00 AM AI Digest Schedule Active!`);
  console.log(`===============================================`);
});