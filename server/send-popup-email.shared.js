/**
 * Email 1 of the welcome flow (Day 0) — sent immediately when a user submits the
 * discount popup. Welcome + discount code.
 *
 * Seasonal: during an active season (see email-seasons.shared.js, currently
 * Christmas) the seasonal variant is sent; otherwise the default template.
 */

import {
  escapeHtml,
  emailShell,
  header,
  heroSection,
  productShowcase,
  discountCode,
  ctaButton,
  benefitsList,
  trustSection,
  guaranteeBanner,
  spacer,
  footer,
  bodyText,
} from './email-design-system.shared.js'
import { getActiveSeason } from './email-seasons.shared.js'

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

const CHRISTMAS_HERO = {
  bgStart: '#7f1d1d',
  bgEnd: '#166534',
  titleColor: '#ffffff',
  textColor: '#fef2f2',
  badgeBg: '#fde68a',
  badgeColor: '#7f1d1d',
}

function buildChristmasHtml({ firstName, discountCode: code, unsubscribeUrl, siteBaseUrl = 'https://aerotuch.shop', productImageUrl }) {
  const safeName = escapeHtml(firstName)
  const base = siteBaseUrl.replace(/\/+$/, '')

  const content =
    header() +
    heroSection({
      title: safeName ? `Merry Christmas, ${safeName}! &#127876;` : 'Merry Christmas! &#127876;',
      subtitle: 'Welcome to AeroTouch &mdash; your holiday gift is inside.',
      badge: 'Christmas Gift: 20% Off',
      theme: CHRISTMAS_HERO,
    }) +
    spacer(8) +
    bodyText(`
      <p style="margin:0 0 4px 0;">Thanks for joining us this holiday season. Here is your personal Christmas discount&mdash;use it for yourself, or give someone you love the gift of comfortable feet. It is good for the next 30 days:</p>
    `) +
    discountCode(code, { label: 'Your Christmas code', description: '20% off your entire order' }) +
    spacer(4) +
    ctaButton('Shop Christmas Gifts', base) +
    productShowcase({ imageUrl: productImageUrl, altText: 'AeroTouch performance insoles', caption: 'A gift that feels good every single step' }) +
    bodyText(`<p style="margin:0 0 8px 0;font-weight:700;color:#0f172a;">Why AeroTouch makes a great gift:</p>`) +
    benefitsList([
      'Useful every day, for runners, nurses, teachers, and desk workers',
      'Targeted arch support with shock-absorbing cushioning',
      'Fits running shoes, work boots, and everyday sneakers',
      'Easy returns: 60-day risk-free guarantee on every order',
    ]) +
    spacer(8) +
    guaranteeBanner() +
    spacer(8) +
    trustSection() +
    footer({ unsubscribeUrl, siteBaseUrl })

  return emailShell(content)
}

function buildHtml({ firstName, discountCode: code, unsubscribeUrl, siteBaseUrl = 'https://aerotuch.shop', productImageUrl, season }) {
  if (season === 'christmas') {
    return buildChristmasHtml({ firstName, discountCode: code, unsubscribeUrl, siteBaseUrl, productImageUrl })
  }
  const safeName = escapeHtml(firstName)
  const base = siteBaseUrl.replace(/\/+$/, '')

  const content =
    header() +
    heroSection({
      title: safeName ? `Welcome to AeroTouch, ${safeName}!` : 'Welcome to AeroTouch!',
      subtitle: 'Your feet are about to feel a whole lot better.',
      badge: '20% OFF YOUR FIRST ORDER',
    }) +
    spacer(8) +
    bodyText(`
      <p style="margin:0 0 4px 0;">Thanks for joining us. We made you a personal discount code&mdash;use it any time in the next 30 days:</p>
    `) +
    discountCode(code, { label: 'Your welcome code', description: '20% off your entire order' }) +
    spacer(4) +
    ctaButton('Shop Now', base) +
    productShowcase({ imageUrl: productImageUrl, altText: 'AeroTouch performance insoles', caption: 'Engineered for all-day comfort and pain relief' }) +
    bodyText(`<p style="margin:0 0 8px 0;font-weight:700;color:#0f172a;">Why thousands choose AeroTouch:</p>`) +
    benefitsList([
      'Targeted arch support that adapts to your foot',
      'Shock-absorbing cushioning for joints and lower back',
      'Breathable, moisture-wicking design for all-day wear',
      'Fits running shoes, work boots, and everyday sneakers',
    ]) +
    spacer(8) +
    guaranteeBanner() +
    spacer(8) +
    trustSection() +
    footer({ unsubscribeUrl, siteBaseUrl })

  return emailShell(content)
}

function buildSubject(firstName, season) {
  if (season === 'christmas') {
    return firstName
      ? `Merry Christmas, ${firstName}! Here's your 20% off gift`
      : "Merry Christmas! Here's your 20% off gift"
  }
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

  const season = getActiveSeason()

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
        subject: buildSubject(safeFirstName, season),
        html: buildHtml({
          firstName: safeFirstName,
          discountCode: safeCode,
          unsubscribeUrl: trimmedUnsubUrl,
          siteBaseUrl,
          productImageUrl,
          season,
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
