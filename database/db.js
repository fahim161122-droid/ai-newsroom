const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Ensure database directory exists
const dbDir = path.join(__dirname, '..', 'database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'newsroom.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Connected to SQLite database.');
  }
});

// Initialize database tables
db.serialize(() => {
  // Subscribers table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT UNIQUE,
      country TEXT,
      categories TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // AI summary cache table
  db.run(`
    CREATE TABLE IF NOT EXISTS cached_summaries (
      article_hash TEXT PRIMARY KEY,
      title TEXT,
      overview TEXT,
      takeaways TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Sent breaking news alerts table (prevents duplicate spam)
  db.run(`
    CREATE TABLE IF NOT EXISTS sent_breaking_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT,
      article_id TEXT,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(email, article_id)
    )
  `);
});

/**
 * Save or update subscriber
 */
function saveUser({ name, email, country, categories }) {
  return new Promise((resolve, reject) => {
    const categoriesStr = JSON.stringify(categories);
    const sql = `
      INSERT INTO users (name, email, country, categories)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET
        name = excluded.name,
        country = excluded.country,
        categories = excluded.categories
    `;
    db.run(sql, [name, email, country, categoriesStr], function (err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, email });
    });
  });
}

/**
 * Completely remove subscriber (Unsubscribe)
 */
function removeUser(email) {
  return new Promise((resolve, reject) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const sql = `DELETE FROM users WHERE LOWER(email) = ?`;
    db.run(sql, [cleanEmail], function (err) {
      if (err) return reject(err);
      resolve({ deleted: this.changes > 0 });
    });
  });
}

/**
 * Retrieve all active subscribers
 */
function getAllUsers() {
  return new Promise((resolve, reject) => {
    const sql = `SELECT name, email, country, categories FROM users`;
    db.all(sql, [], (err, rows) => {
      if (err) return reject(err);
      const parsed = rows.map(r => ({
        ...r,
        categories: JSON.parse(r.categories || '[]')
      }));
      resolve(parsed);
    });
  });
}

/**
 * Check if a breaking alert has already been sent to this user
 */
function hasAlertBeenSent(email, articleId) {
  return new Promise((resolve, reject) => {
    const sql = `SELECT id FROM sent_breaking_alerts WHERE LOWER(email) = LOWER(?) AND article_id = ?`;
    db.get(sql, [email, articleId], (err, row) => {
      if (err) return reject(err);
      resolve(!!row);
    });
  });
}

/**
 * Record that a breaking alert was dispatched to this user
 */
function recordSentAlert(email, articleId) {
  return new Promise((resolve, reject) => {
    const sql = `INSERT OR IGNORE INTO sent_breaking_alerts (email, article_id) VALUES (?, ?)`;
    db.run(sql, [email.toLowerCase(), articleId], (err) => {
      if (err) return reject(err);
      resolve(true);
    });
  });
}

/**
 * Get cached summary for an article by hash
 */
function getCachedSummary(hash) {
  return new Promise((resolve, reject) => {
    const sql = `SELECT overview, takeaways FROM cached_summaries WHERE article_hash = ?`;
    db.get(sql, [hash], (err, row) => {
      if (err) return reject(err);
      if (!row) return resolve(null);
      resolve({
        overview: row.overview,
        keyTakeaways: JSON.parse(row.takeaways || '[]')
      });
    });
  });
}

/**
 * Save an AI summary into cache
 */
function saveCachedSummary(hash, title, overview, takeaways) {
  return new Promise((resolve, reject) => {
    const takeawaysStr = JSON.stringify(takeaways);
    const sql = `
      INSERT OR REPLACE INTO cached_summaries (article_hash, title, overview, takeaways)
      VALUES (?, ?, ?, ?)
    `;
    db.run(sql, [hash, title, overview, takeawaysStr], (err) => {
      if (err) return reject(err);
      resolve(true);
    });
  });
}

module.exports = {
  saveUser,
  removeUser,
  getAllUsers,
  hasAlertBeenSent,
  recordSentAlert,
  getCachedSummary,
  saveCachedSummary
};