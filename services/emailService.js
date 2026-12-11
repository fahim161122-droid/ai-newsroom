const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.init();
  }

  init() {
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      console.log('📧 Nodemailer Gmail Dispatcher active.');
    }
  }

  /**
   * Formats a customized luxury dark-mode newsletter with the user's chosen topics
   */
  async sendPersonalizedDigest(toEmail, userName, country, chosenCategories, articles) {
    if (!this.transporter) {
      this.init();
    }

    if (!this.transporter) {
      console.log(`[Email Simulator] Digest generated for ${userName} (${toEmail}) with ${articles.length} personalized stories.`);
      return { success: true, simulated: true };
    }

    // Format cards in HTML
    const cardsHtml = articles.map(item => `
      <div style="background: #111827; border: 1px solid #1f2937; border-radius: 10px; overflow: hidden; margin-bottom: 20px;">
        <img src="${item.image}" alt="${item.title}" style="width: 100%; height: 180px; object-fit: cover; display: block;" />
        <div style="padding: 16px;">
          <span style="background: rgba(56, 189, 248, 0.15); color: #38bdf8; font-size: 11px; font-weight: bold; padding: 4px 8px; border-radius: 4px; text-transform: uppercase;">
            ${item.category} • ${item.source}
          </span>
          <h3 style="color: #f8fafc; font-size: 16px; margin: 12px 0 8px 0; line-height: 1.4;">${item.smartHeadline || item.title}</h3>
          
          <div style="background: #1e293b; border-left: 3px solid #818cf8; padding: 10px 12px; margin: 12px 0; border-radius: 4px;">
            <p style="color: #e2e8f0; font-size: 13px; margin: 0 0 6px 0; font-weight: bold;">⚡ AI Executive Summary:</p>
            <p style="color: #94a3b8; font-size: 13px; line-height: 1.5; margin: 0;">${item.summary || item.snippet}</p>
          </div>

          <a href="${item.link}" target="_blank" style="display: inline-block; color: #38bdf8; font-size: 13px; font-weight: bold; text-decoration: none; margin-top: 6px;">
            Read Full Coverage &rarr;
          </a>
        </div>
      </div>
    `).join('');

    const mailOptions = {
      from: process.env.EMAIL_FROM || `"AI Newsroom" <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: `⚡ Your Personalized AI News Briefing (${chosenCategories.join(', ')})`,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #070a13; color: #f8fafc; margin: 0; padding: 24px;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #0d121f; border-radius: 12px; border: 1px solid #1e293b; padding: 24px; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
            
            <div style="text-align: center; margin-bottom: 24px;">
              <h1 style="color: #38bdf8; margin: 0; font-size: 26px; letter-spacing: -0.5px;">AI Newsroom</h1>
              <p style="color: #64748b; font-size: 14px; margin-top: 4px;">Your World. Your News. (Curated Specifically For You)</p>
            </div>

            <p style="font-size: 15px; line-height: 1.5; color: #cbd5e1;">
              Hello <strong>${userName}</strong>,<br>
              Here is your live AI briefing covering your selected interests: 
              <span style="color: #818cf8; font-weight: bold;">${chosenCategories.join(', ')}</span>.
            </p>

            <hr style="border: 0; border-top: 1px solid #1e293b; margin: 20px 0;" />

            ${cardsHtml}

            <div style="text-align: center; margin-top: 30px; border-top: 1px solid #1e293b; padding-top: 20px;">
              <p style="color: #64748b; font-size: 12px; margin: 0;">
                You are receiving this because you subscribed on AI Newsroom with ${toEmail}.
              </p>
            </div>

          </div>
        </body>
        </html>
      `
    };

    return await this.transporter.sendMail(mailOptions);
  }
}

module.exports = new EmailService();