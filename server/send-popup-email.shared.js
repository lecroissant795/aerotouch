/**
 * Email 1 of the welcome flow (Day 0) — sent immediately when a user submits the
 * discount popup. Welcome + discount code.
 *
 * One designed template is used year-round (no seasonal variants).
 */

import {
  escapeHtml,
  emailShell,
} from './email-design-system.shared.js'

function sanitizeName(name) {
  return String(name || '')
    .trim()
    .replace(/[^a-zA-Z\s'-]/g, '')
    .slice(0, 50)
}

function sanitizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

// Social profile URLs for the footer icons. An icon only renders when its URL is set.
const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/aerotuch.shop/',
  tiktok: 'https://www.tiktok.com/@aerotuch.shop',
  facebook: 'https://www.facebook.com/people/AeroTouch/61589776461874/',
}

export const IMG_BASE = 'https://aerotuch.shop/email/welcome'
const SEAM_GRADIENT = 'linear-gradient(90deg,#e44104 0%,#d93309 100%)'

function paymentPill(label, width) {
  return `<td style="padding:0 4px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="${width}" align="center" style="width:${width}px;padding:5px 0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:4px;font-size:11px;font-weight:700;color:#334155;font-family:'Helvetica Neue',Arial,sans-serif;">${label}</td></tr></table></td>`
}

function linkedImage({ href, src, alt, width = 600, height }) {
  return `<tr><td style="padding:0;line-height:0;font-size:0;"><a href="${escapeHtml(href)}" style="text-decoration:none;display:block;"><img src="${src}" alt="${escapeHtml(alt)}" width="${width}"${height ? ` height="${height}"` : ''} style="display:block;width:100%;max-width:${width}px;height:auto;border:0;" /></a></td></tr>`
}

/**
 * Default (evergreen) welcome email: the designed 3-panel orange layout. The artwork is
 * image-based, so the personal code, CTA and footer are live HTML below/around the images.
 */
export function buildHtml({ firstName, discountCode: code, unsubscribeUrl, siteBaseUrl = 'https://aerotuch.shop' }) {
  const base = siteBaseUrl.replace(/\/+$/, '')
  const safeName = escapeHtml(firstName)
  const claimUrl = `${base}/?discount=${encodeURIComponent(code)}&utm_source=email&utm_medium=welcome&utm_campaign=welcome_1`
  const font = "font-family:'Helvetica Neue',Arial,sans-serif;"

  const socials = Object.entries(SOCIAL_LINKS)
    .filter(([, url]) => url)
    .map(([name, url]) => `<td style="padding:0 10px;"><a href="${escapeHtml(url)}"><img src="${IMG_BASE}/${name}.png" alt="${name}" height="22" style="display:block;height:22px;width:auto;border:0;" /></a></td>`)
    .join('')

  const nav = [['Shop', '/shop'], ['Bestsellers', '/best-sellers'], ['FAQs', '/support']]
    .map(([label, path]) => `<a href="${escapeHtml(base + path)}" style="color:#333333;text-decoration:none;font-weight:600;">${label}</a>`)
    .join('<span style="color:#94a3b8;"> &nbsp;&bull;&nbsp; </span>')

  const content = `
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#ffffff;">Your 20% off first-order code is inside. Tap to claim it.&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#ffffff;">
      ${linkedImage({ href: claimUrl, src: `${IMG_BASE}/1-welcome.jpg`, alt: 'Welcome to AeroTouch. New subscriber exclusive: 20% off your first pair of AeroTouch insoles. Claim your 20%.', height: 1109 })}
      ${linkedImage({ href: claimUrl, src: `${IMG_BASE}/2-benefits.jpg`, alt: 'What makes our insoles so desirable: shock cushioning, massage nodes, breathable airflow, arch support, fits any shoe. Claim your 20%.', height: 1130 })}
      ${linkedImage({ href: claimUrl, src: `${IMG_BASE}/3-proof.jpg`, alt: 'Why your feet hurt after long days, and the difference you will feel. Join over 50,000 happy walkers.', height: 1763 })}
      <tr>
        <td bgcolor="#dd3b06" style="padding:0 60px 30px 60px;background-color:#dd3b06;background:${SEAM_GRADIENT};">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td align="center" style="padding:26px 22px;background:#fff1ea;border-radius:14px;${font}">
                <p style="margin:0 0 8px 0;font-size:17px;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;color:#1a1a1a;line-height:1.25;">Claim your 20% welcome discount</p>
                <p style="margin:0 0 16px 0;font-size:14px;color:#333333;line-height:1.5;">${safeName ? `${safeName}, step` : 'Step'} into everyday comfort with an exclusive welcome offer on your first pair.</p>
                <div style="padding:10px 14px;border:2px dashed #ea580c;border-radius:10px;background:#ffffff;">
                  <span style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#64748b;font-weight:700;">Your personal code</span><br/>
                  <span style="font-size:24px;font-weight:800;letter-spacing:2px;color:#ea580c;line-height:1.6;">${escapeHtml(code)}</span>
                </div>
                <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:18px auto 0 auto;"><tr><td align="center" style="border-radius:12px;background:#ea580c;"><a href="${escapeHtml(claimUrl)}" style="display:inline-block;padding:15px 38px;color:#ffffff;font-weight:800;font-size:15px;letter-spacing:0.5px;text-decoration:none;border-radius:12px;${font}">CLAIM YOUR 20%</a></td></tr></table>
                <p style="margin:14px 0 0 0;font-size:12px;color:#64748b;line-height:1.5;">Applies automatically when you tap the button, or enter the code at checkout.</p>
                <p style="margin:10px 0 0 0;font-size:12px;color:#333333;">&#9733; 60-Day Risk-Free Comfort Guarantee &middot; Free Shipping &#9733;</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:36px 24px 30px 24px;background:#ffffff;${font}">
          <a href="${escapeHtml(base)}"><img src="${IMG_BASE}/logo.png" alt="AeroTouch" width="175" style="display:block;width:175px;height:auto;border:0;margin:0 auto 14px auto;" /></a>
          <p style="margin:0 0 14px 0;font-size:13px;">${nav}</p>
          <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 14px auto;"><tr>${paymentPill('VISA', 49)}${paymentPill('Mastercard', 84)}${paymentPill('AMEX', 55)}${paymentPill('Apple Pay', 76)}${paymentPill('PayPal', 58)}</tr></table>
          ${socials ? `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 14px auto;"><tr>${socials}</tr></table>` : ''}
          <p style="margin:0;font-size:11px;line-height:1.6;color:#64748b;">&copy; ${new Date().getFullYear()} AeroTouch${unsubscribeUrl ? `<br/><a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748b;text-decoration:underline;">Unsubscribe</a>` : ''}</p>
        </td>
      </tr>
    </table>`

  return emailShell(content)
}

function buildSubject(firstName) {
  return firstName
    ? `${firstName}, here's your 20% off welcome code`
    : "Here's your 20% off welcome code"
}

export async function sendPopupEmail({ firstName, email, discountCode: code, resendApiKey, fromEmail, unsubscribeUrl, siteBaseUrl, productImageUrl }) {
  const safeFirstName = sanitizeName(firstName)
  const safeEmail = sanitizeEmail(email)
  const safeCode = String(code || '')
    .trim()
    .slice(0, 32)

  if (!safeEmail || !safeCode) {
    return { ok: false, status: 400, error: 'email and discountCode are required.' }
  }
  if (!isValidEmail(safeEmail)) {
    return { ok: false, status: 400, error: 'Invalid email address.' }
  }
  if (!resendApiKey) {
    return { ok: false, status: 500, error: 'Email service is not configured yet.' }
  }

  try {
    const trimmedUnsubUrl =
      typeof unsubscribeUrl === 'string' ? unsubscribeUrl.trim() : ''
    const headers = trimmedUnsubUrl
      ? {
          'List-Unsubscribe': `<${trimmedUnsubUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        }
      : undefined

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [safeEmail],
        subject: buildSubject(safeFirstName),
        html: buildHtml({
          firstName: safeFirstName,
          discountCode: safeCode,
          unsubscribeUrl: trimmedUnsubUrl,
          siteBaseUrl,
          productImageUrl,
        }),
        ...(headers ? { headers } : {}),
      }),
    })

    let data = {}
    try {
      data = await response.json()
    } catch {
      data = {}
    }

    if (!response.ok) {
      const resendMessage =
        typeof data?.message === 'string' && data.message.trim()
          ? data.message
          : 'Failed to send discount email.'
      return { ok: false, status: 502, error: resendMessage }
    }

    return { ok: true, status: 200, id: data.id || null }
  } catch (error) {
    console.error('sendPopupEmail provider error:', error)
    return { ok: false, status: 500, error: 'Could not connect to email provider.' }
  }
}
