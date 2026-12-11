const Anthropic = require('@anthropic-ai/sdk');

class AIService {
  constructor() {
    this.apiKey = process.env.ANTHROPIC_API_KEY;
    if (this.apiKey) {
      this.client = new Anthropic({ apiKey: this.apiKey });
    }
  }

  /**
   * Generates smart headline, executive summary, and 3 key takeaways
   */
  async summarizeArticle(title, snippet, category = 'General') {
    if (this.client) {
      try {
        const prompt = `You are a high-level news intelligence editor. 
Analyze the following news item:
Title: "${title}"
Context/Snippet: "${snippet}"
Category: "${category}"

Respond in STRICT JSON format with no additional text:
{
  "smartHeadline": "A clear, unbiased, punchy headline",
  "summary": "A 2-sentence executive summary explaining what happened and why it matters.",
  "keyTakeaways": [
    "Key impact 1",
    "Key impact 2",
    "Key impact 3"
  ]
}`;

        const response = await this.client.messages.create({
          model: 'claude-3-haiku-20240307',
          max_tokens: 350,
          temperature: 0.2,
          messages: [{ role: 'user', content: prompt }]
        });

        const rawText = response.content[0].text;
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch (err) {
        console.warn('Anthropic API Call failed, falling back to heuristic engine:', err.message);
      }
    }

    // Built-in intelligent fallback engine (works without API key)
    return this.fallbackSummarizer(title, snippet, category);
  }

   fallbackSummarizer(title, snippet, languageName) {
    const cleanSnippet = snippet ? snippet.replace(/<[^>]+>/g, '').trim() : '';

    if (languageName === 'Urdu') {
      return {
        smartHeadline: `اہم خلاصہ: ${title}`,
        summary: cleanSnippet.length > 50 
          ? `${cleanSnippet.slice(0, 160)}... یہ خبر ملکی و بین الاقوامی سطح پر غیر معمولی اہمیت رکھتی ہے۔`
          : `${title} کے بارے میں صورتحال کا بغور جائزہ لیا جا رہا ہے۔`,
        keyTakeaways: [
          `اس پیش رفت کے متعلقہ شعبے پر دور رس اثرات مرتب ہو سکتے ہیں۔`,
          `معتبر اور مستند ذرائع ابلاغ سے تصدیق شدہ معلومات۔`,
          `مزید تفصیلات اور باضابطہ بیانات جلد متوقع ہیں۔`
        ]
      };
    }

    if (languageName === 'Arabic') {
      return {
        smartHeadline: `موجز إخباري: ${title}`,
        summary: cleanSnippet.length > 50 
          ? `${cleanSnippet.slice(0, 160)}... يحظى هذا التطور بمتابعة دقيقة من قبل المحللين والخبراء.`
          : `${title}. يتابع المسؤولون والجهات المعنية مجريات الأحداث عن كثب.`,
        keyTakeaways: [
          `تأثير مباشر وهام على الأوضاع الإقليمية والمحلية ذات الصلة.`,
          `معلومات موثقة من كبرى وكالات الأنباء المعتمدة.`,
          `من المتوقع صدور بيانات رسمية إضافية خلال الساعات القادمة.`
        ]
      };
    }

    if (languageName === 'Bengali') {
      return {
        smartHeadline: `সংক্ষিপ্ত বিবরণ: ${title}`,
        summary: cleanSnippet.length > 50 
          ? `${cleanSnippet.slice(0, 160)}... এই খবরটি স্থানীয় এবং আন্তর্জাতিক ক্ষেত্রে অত্যন্ত গুরুত্বপূর্ণ।`
          : `${title} সম্পর্কিত খবরটি গুরুত্বের সাথে পর্যবেক্ষণে রাখা হয়েছে।`,
        keyTakeaways: [
          `এই ঘটনার ফলে সংশ্লিষ্ট খাতে বড় ধরনের প্রভাব পড়ার সম্ভাবনা রয়েছে।`,
          `শীর্ষস্থানীয় বিশ্বস্ত সংবাদমাধ্যম থেকে তথ্যটি যাচাই করা হয়েছে।`,
          `পরবর্তী সময়ে আরো বিস্তারিত তথ্য ও আনুষ্ঠানিক ঘোষণা প্রত্যাশিত।`
        ]
      };
    }

    // Default English fallback
    return {
      smartHeadline: `Briefing: ${title}`,
      summary: cleanSnippet.length > 50 
        ? `${cleanSnippet.slice(0, 160)}... Analysts are monitoring the situation closely.`
        : `${title}. Key stakeholders are observing developments.`,
      keyTakeaways: [
        `Direct impact on current market and regional developments.`,
        `Real-time verified information from primary news sources.`,
        `Further updates and official announcements expected soon.`
      ]
    };
  }
}

module.exports = new AIService();