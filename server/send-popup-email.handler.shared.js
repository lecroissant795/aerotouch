import crypto from 'crypto'
import { sendPopupEmail } from './send-popup-email.shared.js'
import { createWelcomeDiscount } from './create-discount-code.shared.js'
import { readShopifyConfig } from './shopify-admin.shared.js'
import { sendCapiEvent } from './meta-capi.shared.js'
import {
  ensureUnsubscribeToken,
  findClaimByEmail,
  getSupabaseAdmin,
  insertClaim,
  updateClaimResent,
} from './popup-discount-db.shared.js'
import {
  normalizeEmail,
  isValidEmailFormat,
  sanitizeFirstName,
} from './popup-discount-validation.shared.js'

export const POPUP_DUPLICATE_MESSAGE =
  'This email has already received a discount code. Please check your inbox.'

function getResendConfig(getEnv) {
  const resendApiKey =
    getEnv('RESEND_API_KEY') ||
    getEnv('VITE_RESEND_API_KEY')
  const fromEmail =
    getEnv('RESEND_FROM_EMAIL') ||
    getEnv('VITE_RESEND_FROM_EMAIL') ||
    'AeroTouch <onboarding@resend.dev>'
  return { resendApiKey, fromEmail }
}

function generateUnsubscribeToken() {
  return crypto.randomBytes(24).toString('base64url')
}

function buildUnsubscribeUrl(siteBaseUrl, token) {
  if (!siteBaseUrl || !token) return ''
  const base = String(siteBaseUrl).replace(/\/+$/, '')
  return `${base}/api/unsubscribe?token=${encodeURIComponent(token)}`
}

/**
 * Server-side popup discount flow: dedupe by email (case-insensitive), optional Resend resend for duplicates.
 * Never returns discount codes in the response body.
 *
 * @param {{ firstName?: string, email?: string }} payload
 * @param {(name: string) => string} getEnv
 * @param {{ clientIp?: string, clientUserAgent?: string, fbp?: string, fbc?: string, eventSourceUrl?: string }} [clientContext]
 * @returns {Promise<{ status: number, body: Record<string, unknown> }>}
 */
export async function handlePopupDiscountRequest(payload, getEnv, clientContext = {}) {
  const firstName = sanitizeFirstName(payload?.firstName)
  const emailNorm = normalizeEmail(payload?.email)

  // First name is optional (the Christmas banner only asks for email).
  if (!emailNorm) {
    return { status: 400, body: { error: 'Email is required.' } }
  }
  if (!isValidEmailFormat(emailNorm)) {
    return { status: 400, body: { error: 'Invalid email address.' } }
  }

  const supabaseUrl = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL')
  const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) {
    console.error('popup discount: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
    return {
      status: 503,
      body: { error: 'Discount signup is temporarily unavailable.' },
    }
  }

  const admin = getSupabaseAdmin(supabaseUrl, serviceKey)
  const { resendApiKey, fromEmail } = getResendConfig(getEnv)
  const siteBaseUrl = getEnv('SITE_BASE_URL') || getEnv('VITE_SITE_BASE_URL') || ''

  if (!resendApiKey) {
    return { status: 500, body: { error: 'Email service is not configured yet.' } }
  }

  const existing = await findClaimByEmail(admin, emailNorm)
  if (existing) {
    const sendFirst = existing.first_name?.trim() || firstName
    const token = await ensureUnsubscribeToken(admin, existing, generateUnsubscribeToken)
    const unsubscribeUrl = buildUnsubscribeUrl(siteBaseUrl, token)
    const emailResult = await sendPopupEmail({
      firstName: sendFirst,
      email: emailNorm,
      discountCode: existing.discount_code,
      resendApiKey,
      fromEmail,
      unsubscribeUrl,
    })
    if (!emailResult.ok) {
      return { status: emailResult.status, body: { error: emailResult.error } }
    }
    await updateClaimResent(admin, existing.id)
    return {
      status: 200,
      body: {
        ok: true,
        duplicate: true,
        message: POPUP_DUPLICATE_MESSAGE,
        emailResent: true,
      },
    }
  }

  const shopifyConfig = readShopifyConfig(getEnv)
  const discountResult = await createWelcomeDiscount({ firstName, shopifyConfig })
  if (!discountResult.ok) {
    return { status: discountResult.status, body: { error: discountResult.error } }
  }

  const newToken = generateUnsubscribeToken()
  const insertOutcome = await insertClaim(admin, {
    email_normalized: emailNorm,
    first_name: firstName,
    discount_code: discountResult.code,
    status: 'sent',
    unsubscribe_token: newToken,
  })

  if (insertOutcome.conflict) {
    const winner = await findClaimByEmail(admin, emailNorm)
    if (!winner) {
      return {
        status: 500,
        body: { error: 'Could not complete signup. Please try again.' },
      }
    }
    const winnerToken = await ensureUnsubscribeToken(admin, winner, generateUnsubscribeToken)
    const winnerUnsubUrl = buildUnsubscribeUrl(siteBaseUrl, winnerToken)
    const emailResult = await sendPopupEmail({
      firstName: winner.first_name?.trim() || firstName,
      email: emailNorm,
      discountCode: winner.discount_code,
      resendApiKey,
      fromEmail,
      unsubscribeUrl: winnerUnsubUrl,
    })
    if (!emailResult.ok) {
      return { status: emailResult.status, body: { error: emailResult.error } }
    }
    await updateClaimResent(admin, winner.id)
    return {
      status: 200,
      body: {
        ok: true,
        duplicate: true,
        message: POPUP_DUPLICATE_MESSAGE,
        emailResent: true,
      },
    }
  }

  if (insertOutcome.error) {
    return { status: 500, body: { error: insertOutcome.error } }
  }

  const unsubscribeUrl = buildUnsubscribeUrl(siteBaseUrl, newToken)
  const emailResult = await sendPopupEmail({
    firstName,
    email: emailNorm,
    discountCode: discountResult.code,
    resendApiKey,
    fromEmail,
    unsubscribeUrl,
  })
  if (!emailResult.ok) {
    return { status: emailResult.status, body: { error: emailResult.error } }
  }

  // Fire a server-side Meta CAPI Lead event for the new signup.
  // event_id matches a (future) browser-side fbq('track','Lead',...) so Meta can dedupe.
  const leadEventId = crypto.randomUUID()
  await sendCapiEvent({
    eventName: 'Lead',
    eventId: leadEventId,
    eventSourceUrl: clientContext.eventSourceUrl,
    email: emailNorm,
    firstName,
    clientIp: clientContext.clientIp,
    clientUserAgent: clientContext.clientUserAgent,
    fbp: clientContext.fbp,
    fbc: clientContext.fbc,
    customData: { content_name: 'welcome_popup_discount', currency: 'USD', value: 0 },
    getEnv,
  })

  return {
    status: 200,
    body: {
      ok: true,
      duplicate: false,
      leadEventId,
    },
  }
}
