/**
 * Building blocks for the "designed" (image-panel) emails: the orange artwork panels are
 * images, while the personal code, CTA, and footer stay live HTML.
 *
 * Image files live in public/email/<folder>/ and are served from IMG_ROOT.
 */

import { escapeHtml } from './email-design-system.shared.js'

export const SITE = 'https://aerotuch.shop'
export const IMG_ROOT = `${SITE}/email`

// Social profile URLs for the footer icons. An icon only renders when its URL is set.
export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/aerotuch.shop/',
  tiktok: 'https://www.tiktok.com/@aerotuch.shop',
  facebook: 'https://www.facebook.com/people/AeroTouch/61589776461874/',
}

const FONT = "font-family:'Helvetica Neue',Arial,sans-serif;"

/** Shopify-less deep link: the site stores ?discount= and applies it to the checkout. */
export function claimUrl(base, code, campaign) {
  return `${base.replace(/\/+$/, '')}/?discount=${encodeURIComponent(code)}&utm_source=email&utm_medium=welcome_series&utm_campaign=${campaign}`
}

/** Hidden inbox-preview text. */
export function preheader(text) {
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#ffffff;">${escapeHtml(text)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`
}

/** One full-width artwork image that links to `href`. `height` is the 600px-wide height. */
export function linkedImage({ href, src, alt, width = 600, height }) {
  return `<tr><td style="padding:0;line-height:0;font-size:0;"><a href="${escapeHtml(href)}" style="text-decoration:none;display:block;"><img src="${src}" alt="${escapeHtml(alt)}" width="${width}"${height ? ` height="${height}"` : ''} style="display:block;width:100%;max-width:${width}px;height:auto;border:0;" /></a></td></tr>`
}

/** Live personal-code card (goes inside a td that supplies the orange background). */
export function codeCard({ firstName, code, href, heading, intro, note, daysLeft }) {
  const safeName = escapeHtml(firstName)
  const introText = intro || `${safeName ? `${safeName}, step` : 'Step'} into everyday comfort with an exclusive welcome offer on your first pair.`
  const expiry = Number.isFinite(daysLeft) && daysLeft > 0
    ? `<p style="margin:10px 0 0 0;font-size:12px;font-weight:700;color:#c2410c;">Your code expires in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}</p>`
    : ''
  return `
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td align="center" style="padding:26px 22px;background:#fff1ea;border-radius:14px;${FONT}">
                <p style="margin:0 0 8px 0;font-size:17px;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;color:#1a1a1a;line-height:1.25;">${escapeHtml(heading)}</p>
                <p style="margin:0 0 16px 0;font-size:14px;color:#333333;line-height:1.5;">${introText}</p>
                <div style="padding:10px 14px;border:2px dashed #ea580c;border-radius:10px;background:#ffffff;">
                  <span style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#64748b;font-weight:700;">Your personal code</span><br/>
                  <span style="font-size:24px;font-weight:800;letter-spacing:2px;color:#ea580c;line-height:1.6;">${escapeHtml(code)}</span>
                </div>
                <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:18px auto 0 auto;"><tr><td align="center" style="border-radius:12px;background:#ea580c;"><a href="${escapeHtml(href)}" style="display:inline-block;padding:15px 38px;color:#ffffff;font-weight:800;font-size:15px;letter-spacing:0.5px;text-decoration:none;border-radius:12px;${FONT}">CLAIM YOUR 20%</a></td></tr></table>
                <p style="margin:14px 0 0 0;font-size:12px;color:#64748b;line-height:1.5;">${note || 'Applies automatically when you tap the button, or enter the code at checkout.'}</p>
                ${expiry}
                <p style="margin:10px 0 0 0;font-size:12px;color:#333333;">&#9733; 60-Day Risk-Free Comfort Guarantee &middot; Free Shipping &#9733;</p>
              </td>
            </tr>
          </table>`
}

function paymentPill(label, width) {
  return `<td style="padding:0 4px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="${width}" align="center" style="width:${width}px;padding:5px 0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:4px;font-size:11px;font-weight:700;color:#334155;${FONT}">${label}</td></tr></table></td>`
}

/** White footer: logo, nav, payment badges, social icons, copyright + unsubscribe. */
export function designedFooter({ base, unsubscribeUrl }) {
  const root = base.replace(/\/+$/, '')
  const socials = Object.entries(SOCIAL_LINKS)
    .filter(([, url]) => url)
    .map(([name, url]) => `<td style="padding:0 10px;"><a href="${escapeHtml(url)}"><img src="${IMG_ROOT}/welcome/${name}.png" alt="${name}" height="22" style="display:block;height:22px;width:auto;border:0;" /></a></td>`)
    .join('')
  const nav = [['Shop', '/shop'], ['Bestsellers', '/best-sellers'], ['FAQs', '/support']]
    .map(([label, path]) => `<a href="${escapeHtml(root + path)}" style="color:#333333;text-decoration:none;font-weight:600;">${label}</a>`)
    .join('<span style="color:#94a3b8;"> &nbsp;&bull;&nbsp; </span>')
  return `
      <tr>
        <td align="center" style="padding:36px 24px 30px 24px;background:#ffffff;${FONT}">
          <a href="${escapeHtml(root)}"><img src="${IMG_ROOT}/welcome/logo.png" alt="AeroTouch" width="175" style="display:block;width:175px;height:auto;border:0;margin:0 auto 14px auto;" /></a>
          <p style="margin:0 0 14px 0;font-size:13px;">${nav}</p>
          <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 14px auto;"><tr>${paymentPill('VISA', 49)}${paymentPill('Mastercard', 84)}${paymentPill('AMEX', 55)}${paymentPill('Apple Pay', 76)}${paymentPill('PayPal', 58)}</tr></table>
          ${socials ? `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 14px auto;"><tr>${socials}</tr></table>` : ''}
          <p style="margin:0;font-size:11px;line-height:1.6;color:#64748b;">&copy; ${new Date().getFullYear()} AeroTouch${unsubscribeUrl ? `<br/><a href="${escapeHtml(unsubscribeUrl)}" style="color:#64748b;text-decoration:underline;">Unsubscribe</a>` : ''}</p>
        </td>
      </tr>`
}
