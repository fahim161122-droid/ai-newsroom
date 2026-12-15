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
  ES: { lang: 'es', gl: 'ES', ceid: 'ES:es', languageName: 'Spanish' },
  US: { lang: 'en-US', gl: 'US', ceid: 'US:en', languageName: 'English' },
  GB: { lang: 'en-GB', gl: 'GB', ceid: 'GB:en', languageName: 'English' },
  CA: { lang: 'en-CA', gl: 'CA', ceid: 'CA:en', languageName: 'English' }
};

const EDITORIAL_THEMES = {
  JUSTICE: [
    'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1453733190371-0a9bedd82893?auto=format&fit=crop&w=900&q=80'
  ],
  POLITICS: [
    'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=900&q=80'
  ],
  BUSINESS: [
    'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=80'
  ],
  SPORTS: [
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=900&q=80'
  ],
  TECHNOLOGY: [
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=900&q=80'
  ],
  GENERAL: [
    'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1526470608268-f674ce90ebd4?auto=format&fit=crop&w=900&q=80'
  ]
};

class NewsService {
  pickBestPhotoForStory(title, index = 0) {
    const text = (title || '').toLowerCase();

    if (
      text.includes('আদালত') || text.includes('মামলা') || text.includes('সিআইডি') || text.includes('আইন') || text.includes('বিচার') ||
      text.includes('عدالت') || text.includes('قانون') || text.includes('court') || text.includes('arrest')
    ) {
      return EDITORIAL_THEMES.JUSTICE[index % EDITORIAL_THEMES.JUSTICE.length];
    }

    if (
      text.includes('হাসিনা') || text.includes('মন্ত্রী') || text.includes('সরকার') || text.includes('সংসদ') || text.includes('নির্বাচন') ||
      text.includes('وزیر') || text.includes('حکومت') || text.includes('politics') || text.includes('president')
    ) {
      return EDITORIAL_THEMES.POLITICS[index % EDITORIAL_THEMES.POLITICS.length];
    }

    if (
      text.includes('টাকা') || text.includes('ব্যাংক') || text.includes('বাজার') || text.includes('পুঁজিবাজার') ||
      text.includes('روپیہ') || text.includes('اقتصاد') || text.includes('market') || text.includes('bank')
    ) {
      return EDITORIAL_THEMES.BUSINESS[index % EDITORIAL_THEMES.BUSINESS.length];
    }

    if (text.includes('ক্রিকেট') || text.includes('ফুটবল') || text.includes('খেলা') || text.includes('cricket') || text.includes('match')) {
      return EDITORIAL_THEMES.SPORTS[index % EDITORIAL_THEMES.SPORTS.length];
    }

    if (text.includes('প্রযুক্তি') || text.includes('এআই') || text.includes('tech') || text.includes('ai') || text.includes('space')) {
      return EDITORIAL_THEMES.TECHNOLOGY[index % EDITORIAL_THEMES.TECHNOLOGY.length];
    }

    return EDITORIAL_THEMES.GENERAL[index % EDITORIAL_THEMES.GENERAL.length];
  }

  // Calculate relative time (e.g., "14 mins ago", "2 hours ago")
  getTimeAgo(dateString) {
    const now = new Date();
    const past = new Date(dateString);
    const diffMs = now - past;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return past.toLocaleDateString();
  }

  async fetchNews({ category = 'TOP', country = 'US', search = '' }) {
    try {
      const countryCode = (country || 'US').toUpperCase();
      const locale = COUNTRY_LOCALES[countryCode] || COUNTRY_LOCALES.US;
      let url = '';

      if (search && search.trim() !== '') {
        const query = encodeURIComponent(search.trim());
        url = `https://news.google.com/rss/search?q=${query}&hl=${locale.lang}&gl=${locale.gl}&ceid=${locale.ceid}`;
      } else if (category && category.toUpperCase() !== 'TOP') {
        url = `https://news.google.com/rss/headlines/section/topic/${category.toUpperCase()}?hl=${locale.lang}&gl=${locale.gl}&ceid=${locale.ceid}`;
      } else {
        // TOP category pulls the real-time breaking live headlines
        url = `https://news.google.com/rss?hl=${locale.lang}&gl=${locale.gl}&ceid=${locale.ceid}`;
      }

      const feed = await parser.parseURL(url);
      let items = feed.items || [];

      // Sort by latest publication date first (Breaking freshness)
      items.sort((a, b) => new Date(b.pubDate || 0) - new Date(a.pubDate || 0));

      // Limit to top 15 hot stories
      items = items.slice(0, 15);

      const articles = items.map((item, index) => {
        const titleParts = (item.title || '').split(' - ');
        let source = item.source || 'News Wire';
        if (titleParts.length > 1) source = titleParts.pop();
        if (typeof source === 'object') source = source._ || 'Verified Press';

        const cleanTitle = titleParts.join(' - ').trim() || item.title;
        const photo = this.pickBestPhotoForStory(cleanTitle, index);

        const cleanSnippet = (item.contentSnippet || item.content || cleanTitle)
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim();

        // Hot & Breaking priority tag
        const isBreaking = index < 3;
        const badgeLabel = isBreaking ? '🔴 BREAKING' : '🔥 HOT';

        return {
          id: `news-${Date.now()}-${index}`,
          title: cleanTitle,
          link: item.link,
          pubDate: item.pubDate || new Date().toISOString(),
          timeAgo: this.getTimeAgo(item.pubDate),
          source: source,
          snippet: cleanSnippet.length > 150 ? `${cleanSnippet.slice(0, 150)}...` : cleanSnippet,
          category: badgeLabel,
          country: countryCode,
          languageName: locale.languageName,
          image: photo,
          isBreaking: isBreaking
        };
      });

      return articles;
    } catch (error) {
      console.error('Error fetching RSS:', error.message);
      return [];
    }
  }
}

module.exports = new NewsService();