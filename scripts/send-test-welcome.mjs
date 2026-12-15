/**
 * Send a test copy of the Email 1 (welcome + code) template.
 *
 * The images are attached inline (cid:), so they render even before the site
 * (and /email/welcome/*) is deployed. The discount code is a fake test code.
 *
 * PowerShell:
 *   $env:RESEND_API_KEY = "re_..."            # your key, this terminal session only
 *   $env:RESEND_FROM_EMAIL = "AeroTouch <hello@aerotuch.shop>"   # optional, needs a verified domain
 *   node scripts/send-test-welcome.mjs you@example.com [FirstName]
 *
 * Flags: --dry   build the email and print a summary without sending
 *        --remote  keep the hosted https://aerotuch.shop/email/welcome URLs (use after deploy)
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { buildHtml, IMG_BASE } from '../server/send-popup-email.shared.js'

const args = process.argv.slice(2)
const flags = new Set(args.filter((a) => a.startsWith('--')))
const [to, firstName = ''] = args.filter((a) => !a.startsWith('--'))
const dry = flags.has('--dry')
const remote = flags.has('--remote')

if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
  console.error('Usage: node scripts/send-test-welcome.mjs <your-email> [FirstName] [--dry] [--remote]')
  process.exit(1)
}
const apiKey = process.env.RESEND_API_KEY
if (!apiKey && !dry) {
  console.error('Set RESEND_API_KEY in this terminal first (see the comment at the top of this file).')
  process.exit(1)
}
const from = process.env.RESEND_FROM_EMAIL || 'AeroTouch <onboarding@resend.dev>'

const imgDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'email', 'welcome')
const files = ['1-welcome.jpg', '2-benefits.jpg', '3-proof.jpg', 'logo.png', 'instagram.png', 'tiktok.png', 'facebook.png']

let html = buildHtml({
  firstName,
  discountCode: 'WELCOME-TEST01',
  unsubscribeUrl: 'https://aerotuch.shop/api/unsubscribe?token=test',
  siteBaseUrl: 'https://aerotuch.shop',
})

const attachments = []
if (!remote) {
  for (const f of files) {
    const url = `${IMG_BASE}/${f}`
    if (!html.includes(url)) continue
    const cid = f.replace(/\.[^.]+$/, '') + '@aerotouch'
    html = html.replaceAll(url, `cid:${cid}`)
    attachments.push({ filename: f, content: readFileSync(join(imgDir, f)).toString('base64'), content_id: cid })
  }
}

const subject = `[TEST] ${firstName ? firstName + ", h" : "H"}ere's your 20% off welcome code`
console.log(`to=${to} from=${from} images=${remote ? 'hosted URLs' : attachments.length + ' inline'} html=${html.length} bytes`)
if (dry) {
  console.log('Dry run: nothing sent.')
  process.exit(0)
}

const res = await fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ from, to: [to], subject, html, ...(attachments.length ? { attachments } : {}) }),
})
const data = await res.json().catch(() => ({}))
if (!res.ok) {
  console.error(`Resend error ${res.status}:`, data?.message || data)
  process.exit(1)
}
console.log('Sent. Resend id:', data.id)
