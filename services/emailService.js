const nodemailer = require('nodemailer');

// Cloud-optimized Gmail dispatcher with short connection timeouts
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000
});

transporter.verify((error) => {
  if (error) {
    console.warn('⚠️ Nodemailer cloud verification note:', error.message);
  } else {
    console.log('✉️ Nodemailer Gmail Dispatcher active and ready.');
  }
});

const getBaseUrl = () => process.env.RENDER_EXTERNAL_URL || 'https://ai-newsroom-eh8n.onrender.com';

/**
 * 🔴 Send Immediate Breaking / Hot News Alert Email
 */
async function sendBreakingAlertEmail(user, article, categoryName) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return false;

  const unsubscribeUrl = `${getBaseUrl()}/api/users/unsubscribe?email=${encodeURIComponent(user.email)}`;
  const summaryText = article.summary ? article.summary.overview : article.snippet;
  const takeaways = (article.summary && article.summary.keyTakeaways) ? article.summary.keyTakeaways : [];

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Breaking News Alert</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #070a13; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #070a13; padding: 20px 0;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" style="max-width: 600px; margin: 0 auto; background: #0c1222; border: 1px solid #dc2626; border-radius: 14px; overflow: hidden;">
              <!-- Red Breaking Banner -->
              <tr>
                <td style="background: linear-gradient(90deg, #b91c1c, #ef4444); padding: 14px 24px; text-align: center;">
                  <span style="color: #ffffff; font-weight: 800; font-size: 14px; letter-spacing: 2px; text-transform: uppercase;">
                    🔴 BREAKING NEWS ALERT • ${categoryName.toUpperCase()}
                  </span>
                </td>
              </tr>
              <!-- Story Content -->
              <tr>
                <td style="padding: 24px;">
                  ${article.imageUrl ? `<img src="${article.imageUrl}" alt="News Image" style="width: 100%; height: 220px; object-fit: cover; border-radius: 8px; margin-bottom: 16px; display: block;" />` : ''}
                  
                  <span style="background: rgba(239, 68, 68, 0.2); color: #f87171; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 20px; text-transform: uppercase;">
                    ${article.source || 'News Wire'}
                  </span>

                  <h1 style="color: #ffffff; font-size: 20px; font-weight: 800; line-height: 1.4; margin: 12px 0 10px 0;">
                    ${article.title}
                  </h1>

                  <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
                    ${summaryText}
                  </p>

                  ${takeaways.length > 0 ? `
                    <div style="background: #111827; border-left: 3px solid #ef4444; padding: 12px 16px; border-radius: 6px; margin-bottom: 20px;">
                      <h4 style="color: #ef4444; font-size: 12px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">Key Takeaways:</h4>
                      <ul style="margin: 0; padding-left: 18px; color: #94a3b8; font-size: 13px;">
                        ${takeaways.map(t => `<li style="margin-bottom: 4px;">${t}</li>`).join('')}
                      </ul>
                    </div>
                  ` : ''}

                  <div style="text-align: center; margin: 24px 0 10px 0;">
                    <a href="${article.link}" target="_blank" style="background: #ef4444; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 28px; border-radius: 8px; display: inline-block;">
                      Read Full Story →
                    </a>
                  </div>

                  <!-- Unsubscribe Option -->
                  <div style="border-top: 1px solid #1e293b; margin-top: 28px; padding-top: 16px; text-align: center; color: #64748b; font-size: 11px;">
                    <p style="margin: 0 0 6px 0;">Sent instantly to ${user.email} based on your selected interests.</p>
                    <p style="margin: 0;">
                      <a href="${unsubscribeUrl}" target="_blank" style="color: #f87171; text-decoration: underline;">
                        Click here to Unsubscribe from alerts
                      </a>
                    </p>
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const mailOptions = {
    from: process.env.EMAIL_FROM || `"AI Newsroom Alert" <${process.env.SMTP_USER}>`,
    to: user.email,
    subject: `🔴 BREAKING: ${article.title.slice(0, 75)}...`,
    html
  };

  await transporter.sendMail(mailOptions);
  console.log(`🚨 Breaking alert sent to ${user.email}: ${article.title.slice(0, 40)}...`);
  return true;
}

/**
 * 📅 Send Standard Daily Digest
 */
async function sendDigestEmail(user, categorizedNews) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return false;

  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const unsubscribeUrl = `${getBaseUrl()}/api/users/unsubscribe?email=${encodeURIComponent(user.email)}`;

  let sectionsHTML = '';
  for (const cat of user.categories) {
    const items = categorizedNews[cat] || [];
    if (items.length === 0) continue;

    let cardsHTML = '';
    for (const item of items.slice(0, 2)) {
      const summaryText = item.summary ? item.summary.overview : item.snippet;
      const takeawaysHTML = (item.summary && item.summary.keyTakeaways)
        ? `<ul style="margin: 8px 0 0 16px; padding: 0; color: #94a3b8; font-size: 13px;">
            ${item.summary.keyTakeaways.map(t => `<li style="margin-bottom: 4px;">${t}</li>`).join('')}
           </ul>`
        : '';

      cardsHTML += `
        <div style="background: #111827; border: 1px solid #1e293b; border-radius: 10px; margin-bottom: 16px; overflow: hidden;">
          ${item.imageUrl ? `<img src="${item.imageUrl}" alt="${item.title}" style="width: 100%; height: 180px; object-fit: cover; display: block;" />` : ''}
          <div style="padding: 16px;">
            <span style="background: rgba(56, 189, 248, 0.15); color: #38bdf8; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 20px; text-transform: uppercase;">${item.source || 'News'}</span>
            <h3 style="color: #f1f5f9; font-size: 16px; margin: 10px 0 8px 0; line-height: 1.4;">${item.title}</h3>
            <p style="color: #cbd5e1; font-size: 13px; line-height: 1.6; margin: 0 0 10px 0;">${summaryText}</p>
            ${takeawaysHTML}
            <div style="margin-top: 12px;">
              <a href="${item.link}" target="_blank" style="color: #38bdf8; font-size: 13px; font-weight: 600; text-decoration: none;">Read Full Story →</a>
            </div>
          </div>
        </div>
      `;
    }

    sectionsHTML += `
      <div style="margin-bottom: 28px;">
        <div style="border-left: 4px solid #38bdf8; padding-left: 12px; margin-bottom: 14px;">
          <h2 style="color: #38bdf8; font-size: 16px; font-weight: 800; margin: 0; text-transform: uppercase; letter-spacing: 1px;">${cat.toUpperCase()}</h2>
        </div>
        ${cardsHTML}
      </div>
    `;
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Your AI Newsroom Digest</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #070a13; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #070a13; padding: 24px 0;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" style="max-width: 600px; margin: 0 auto; background: #0c1222; border: 1px solid #1e293b; border-radius: 14px; overflow: hidden; padding: 28px;">
              <tr>
                <td>
                  <div style="text-align: center; border-bottom: 1px solid #1e293b; padding-bottom: 20px; margin-bottom: 24px;">
                    <span style="font-size: 28px;">⚡</span>
                    <h1 style="color: #f1f5f9; font-size: 22px; margin: 6px 0 4px 0; font-weight: 800;">AI Newsroom Digest</h1>
                    <p style="color: #64748b; font-size: 12px; margin: 0; text-transform: uppercase; letter-spacing: 1px;">${dateStr} • Personalized for ${user.name}</p>
                  </div>

                  ${sectionsHTML}

                  <div style="border-top: 1px solid #1e293b; padding-top: 20px; text-align: center; color: #475569; font-size: 11px;">
                    <p style="margin: 0 0 6px 0;">You are receiving this digest because you subscribed at AI Newsroom.</p>
                    <p style="margin: 0 0 10px 0;">
                      <a href="${unsubscribeUrl}" target="_blank" style="color: #ef4444; text-decoration: underline; font-weight: 600;">
                        Click here to Unsubscribe at any time
                      </a>
                    </p>
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const mailOptions = {
    from: process.env.EMAIL_FROM || `"AI Newsroom" <${process.env.SMTP_USER}>`,
    to: user.email,
    subject: `⚡ Your AI News Briefing - ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
    html
  };

  await transporter.sendMail(mailOptions);
  console.log(`✉️ Digest dispatched successfully to ${user.email}`);
  return true;
}

module.exports = {
  sendBreakingAlertEmail,
  sendDigestEmail
};