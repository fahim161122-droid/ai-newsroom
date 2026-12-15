const Parser = require('rss-parser');
const parser = new Parser({
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  },
  timeout: 10000
});

const COUNTRY_LOCALES = {
  BD: { lang: 'bn', gl: 'BD', ceid: 'BD:bn', languageName: 'Bengali' },
  PK: { lang: 'ur', gl: 'PK', ceid: 'PK:ur', languageName: 'Urdu' },
  SA: { lang: 'ar', gl: 'SA', ceid: 'SA:ar', languageName: 'Arabic' },
  AE: { lang: 'ar', gl: 'AE', ceid: 'AE:ar', languageName: 'Arabic' },
  IN: { lang: 'hi', gl: 'IN', ceid: 'IN:hi', languageName: 'Hindi' },
  DE: { lang: 'de', gl: 'DE', ceid: 'DE:de', languageName: 'German' },
  FR: { lang: 'fr', gl: 'FR', ceid: 'FR:fr', languageName: 'French' },
  EG: { lang: 'ar', gl: 'EG', ceid: 'EG:ar', languageName: 'Arabic' },
  US: { lang: 'en', gl: 'US', ceid: 'US:en', languageName: 'English' },
  GB: { lang: 'en', gl: 'GB', ceid: 'GB:en', languageName: 'English' }
};

const CATEGORY_TOPICS = {
  technology: 'TECHNOLOGY',
  business: 'BUSINESS',
  world: 'WORLD',
  sports: 'SPORTS',
  science: 'SCIENCE',
  health: 'HEALTH'
};

const THEMATIC_IMAGES = {
  justice: [
    'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=800&q=80'
  ],
  politics: [
    'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=800&q=80'
  ],
  business: [
    'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80'
  ],
  technology: [
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80'
  ],
  sports: [
    'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80'
  ],
  general: [
    'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1586339949916-3e9457bef6d3?auto=format&fit=crop&w=800&q=80'
  ]
};

function assignEditorialImage(title, category) {
  const t = (title || '').toLowerCase();
  if (t.includes('police') || t.includes('court') || t.includes('arrest') || t.includes('cid') || t.includes('jail') || t.includes('case')) {
    return THEMATIC_IMAGES.justice[Math.floor(Math.random() * THEMATIC_IMAGES.justice.length)];
  }
  if (t.includes('election') || t.includes('minister') || t.includes('parliament') || t.includes('government') || t.includes('bnp') || t.includes('hasina')) {
    return THEMATIC_IMAGES.politics[Math.floor(Math.random() * THEMATIC_IMAGES.politics.length)];
  }
  if (category === 'business' || t.includes('bank') || t.includes('market') || t.includes('stock') || t.includes('taka') || t.includes('dollar')) {
    return THEMATIC_IMAGES.business[Math.floor(Math.random() * THEMATIC_IMAGES.business.length)];
  }
  if (category === 'technology' || t.includes('ai') || t.includes('chip') || t.includes('google') || t.includes('meta') || t.includes('apple')) {
    return THEMATIC_IMAGES.technology[Math.floor(Math.random() * THEMATIC_IMAGES.technology.length)];
  }
  if (category === 'sports' || t.includes('cricket') || t.includes('football') || t.includes('match') || t.includes('fifa')) {
    return THEMATIC_IMAGES.sports[Math.floor(Math.random() * THEMATIC_IMAGES.sports.length)];
  }
  return THEMATIC_IMAGES.general[Math.floor(Math.random() * THEMATIC_IMAGES.general.length)];
}

function getTimeAgo(date) {
  if (!date) return 'Recently';
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

async function fetchNews(countryCode = 'US', category = null) {
  const cCode = (countryCode || 'US').toUpperCase();
  const locale = COUNTRY_LOCALES[cCode] || COUNTRY_LOCALES.US;

  let rssUrl;
  if (category && CATEGORY_TOPICS[category.toLowerCase()]) {
    const topic = CATEGORY_TOPICS[category.toLowerCase()];
    rssUrl = `https://news.google.com/rss/headlines/section/topic/${topic}?hl=${locale.lang}&gl=${locale.gl}&ceid=${locale.ceid}`;
  } else {
    rssUrl = `https://news.google.com/rss?hl=${locale.lang}&gl=${locale.gl}&ceid=${locale.ceid}`;
  }

  try {
    const feed = await parser.parseURL(rssUrl);
    return (feed.items || []).slice(0, 20).map((item, idx) => {
      const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
      const ageHours = (Date.now() - pubDate.getTime()) / (1000 * 60 * 60);
      const isBreaking = ageHours <= 4 && idx < 5;

      const parts = (item.title || '').split(' - ');
      const cleanTitle = parts.length > 1 ? parts.slice(0, -1).join(' - ') : item.title;
      const source = parts.length > 1 ? parts[parts.length - 1] : (feed.title || 'News Wire');

      return {
        id: item.guid || item.link || String(idx),
        title: cleanTitle,
        source: source.trim(),
        link: item.link,
        pubDate: item.pubDate,
        timeAgo: getTimeAgo(item.pubDate),
        snippet: item.contentSnippet || item.content || cleanTitle,
        imageUrl: assignEditorialImage(cleanTitle, category),
        isBreaking,
        language: locale.lang
      };
    });
  } catch (err) {
    console.error(`RSS Fetch Error (${cCode}/${category}):`, err.message);
    return [];
  }
}

module.exports = {
  fetchNews,
  getTopNews: fetchNews
};