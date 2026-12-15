/**
 * Email 1 of the welcome flow (Day 0) — sent immediately when a user submits the
 * discount popup. Welcome + discount code.
 *
 * One designed template is used year-round (no seasonal variants).
 */

import { emailShell } from './email-design-system.shared.js'
import {
  SITE,
  IMG_ROOT,
  claimUrl,
  preheader,
  linkedImage,
  codeCard,
  designedFooter,
} from './email-designed.shared.js'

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

export const IMG_BASE = `${IMG_ROOT}/welcome`
const SEAM_GRADIENT = 'linear-gradient(90deg,#e44104 0%,#d93309 100%)'

/**
 * Email 1 (welcome + code): the designed 3-panel orange layout. The artwork is
 * image-based, so the personal code, CTA and footer are live HTML below the images.
 */
export function buildHtml({ firstName, discountCode: code, unsubscribeUrl, siteBaseUrl = SITE }) {
  const base = siteBaseUrl.replace(/\/+$/, '')
  const href = claimUrl(base, code, 'welcome_1')

  const content = `
    ${preheader('Your 20% off first-order code is inside. Tap to claim it.')}
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#ffffff;">
      ${linkedImage({ href, src: `${IMG_BASE}/1-welcome.jpg`, alt: 'Welcome to AeroTouch. New subscriber exclusive: 20% off your first pair of AeroTouch insoles. Claim your 20%.', height: 1109 })}
      ${linkedImage({ href, src: `${IMG_BASE}/2-benefits.jpg`, alt: 'What makes our insoles so desirable: shock cushioning, massage nodes, breathable airflow, arch support, fits any shoe. Claim your 20%.', height: 1130 })}
      ${linkedImage({ href, src: `${IMG_BASE}/3-proof.jpg`, alt: 'Why your feet hurt after long days, and the difference you will feel. Join over 50,000 happy walkers.', height: 1763 })}
      <tr>
        <td bgcolor="#dd3b06" style="padding:0 60px 30px 60px;background-color:#dd3b06;background:${SEAM_GRADIENT};">${codeCard({ firstName, code, href, heading: 'Claim your 20% welcome discount' })}
        </td>
      </tr>${designedFooter({ base, unsubscribeUrl })}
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
