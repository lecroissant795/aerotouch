/**
 * Send a test copy of one of the welcome-series emails.
 *
 * Images are attached inline (cid:), so they render even before the site (and
 * /email/*) is deployed. The discount code is a fake test code.
 *
 * PowerShell:
 *   $env:RESEND_API_KEY = "re_..."            # your key, this terminal session only
 *   $env:RESEND_FROM_EMAIL = "AeroTouch <hello@aerotuch.shop>"   # optional, needs a verified domain
 *   node scripts/send-test-welcome.mjs you@example.com [FirstName] [--email=2]
 *
 * --email=N  which email of the series (1 = welcome, 2 = reminder, ... default 1)
 * --dry      build the email and print a summary without sending
 * --remote   keep the hosted https://aerotuch.shop/email/... URLs (use after deploy)
 */
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { buildHtml } from '../server/send-popup-email.shared.js'
import { WELCOME_SERIES_STEPS } from '../server/welcome-series-templates.shared.js'
import { IMG_ROOT } from '../server/email-designed.shared.js'

const args = process.argv.slice(2)
const flags = args.filter((a) => a.startsWith('--'))
const [to, firstName = ''] = args.filter((a) => !a.startsWith('--'))
const dry = flags.includes('--dry')
const remote = flags.includes('--remote')
const number = Number((flags.find((f) => f.startsWith('--email=')) || '--email=1').split('=')[1])

if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
  console.error('Usage: node scripts/send-test-welcome.mjs <your-email> [FirstName] [--email=N] [--dry] [--remote]')
  process.exit(1)
}
const apiKey = process.env.RESEND_API_KEY
if (!apiKey && !dry) {
  console.error('Set RESEND_API_KEY in this terminal first (see the comment at the top of this file).')
  process.exit(1)
}
const from = process.env.RESEND_FROM_EMAIL || 'AeroTouch <onboarding@resend.dev>'

const params = {
  firstName,
  discountCode: 'WELCOME-TEST01',
  unsubscribeUrl: 'https://aerotuch.shop/api/unsubscribe?token=test',
  siteBaseUrl: 'https://aerotuch.shop',
  daysLeft: 28,
}
let subject
let html
if (number === 1) {
  subject = `${firstName ? firstName + ", h" : "H"}ere's your 20% off welcome code`
  html = buildHtml(params)
} else {
  const step = WELCOME_SERIES_STEPS.find((s) => s.number === number)
  if (!step) {
    console.error(`No email #${number}. Available: 1, ${WELCOME_SERIES_STEPS.map((s) => s.number).join(', ')}`)
    process.exit(1)
  }
  ;({ subject, html } = step.build(params))
}
subject = `[TEST] ${subject}`

// Inline every hosted image that exists under public/email so it renders without a deploy.
const publicEmail = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'email')
const attachments = []
if (!remote) {
  const urls = [...new Set(html.match(new RegExp(`${IMG_ROOT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/[A-Za-z0-9_./-]+`, 'g')) || [])]
  for (const url of urls) {
    const rel = url.slice(IMG_ROOT.length + 1)
    const file = join(publicEmail, rel)
    if (!existsSync(file)) continue
    const cid = rel.replace(/[^A-Za-z0-9]/g, '-') + '@aerotouch'
    // Background images in <td style="background-image:url('...')"> can't use cid in most
    // clients, so only <img src> and background= attributes are inlined.
    html = html.replaceAll(`"${url}"`, `"cid:${cid}"`)
    if (html.includes(`cid:${cid}`)) attachments.push({ filename: rel.replace(/\//g, '_'), content: readFileSync(file).toString('base64'), content_id: cid })
  }
}

console.log(`email #${number} to=${to} from=${from} images=${remote ? 'hosted URLs' : attachments.length + ' inline'} html=${html.length} bytes`)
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
