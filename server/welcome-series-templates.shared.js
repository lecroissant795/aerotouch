/**
 * Welcome-series templates. The full 8-email flow:
 *
 *   1. Welcome + code   (Day 0, sent at signup; see send-popup-email.shared.js)
 *   2. Reminder         (Day 2)
 *   3. Testimonials     (Day 4)
 *   4. Educational      (Day 7)
 *   5. The Mint Editorial (Day 10)
 *   6. Founder's Words  (Day 14)
 *   7. You Forgot Your Code (Day 21)
 *   8. Last Chance      (Day 28; code expires Day 30)
 *
 * Emails 2-8 are driven by the daily cron via WELCOME_SERIES_STEPS at the bottom.
 */

import {
  BRAND,
  escapeHtml,
  emailShell,
  header,
  heroSection,
  productShowcase,
  discountCode,
  ctaButton,
  secondaryButton,
  benefitsList,
  trustSection,
  guaranteeBanner,
  bodyText,
  spacer,
  divider,
  footer,
} from './email-design-system.shared.js'
import {
  SITE,
  IMG_ROOT,
  claimUrl,
  preheader,
  linkedImage,
  codeCard,
  designedFooter,
} from './email-designed.shared.js'

const SITE_BASE = SITE


/**
 * Email 2 (Day 2): Discount reminder, the designed orange layout. The artwork is split
 * around the code card so the subscriber's own code can be shown live:
 * [top image] + [live code card on a matching gradient strip] + [bottom image].
 */
const REMINDER_IMG = `${IMG_ROOT}/reminder`

export function buildReminderEmail({ firstName, discountCode: code, unsubscribeUrl, daysLeft }) {
  const subject = firstName
    ? `${firstName}, your 20% off is still waiting`
    : 'Your 20% off is still waiting'
  const base = SITE_BASE
  const href = claimUrl(base, code, 'welcome_2_reminder')

  const content = `
    ${preheader('You haven\'t claimed your welcome savings yet. Your code is still active.')}
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#ffffff;">
      ${linkedImage({ href, src: `${REMINDER_IMG}/1-top.jpg`, alt: "Don't miss out: your 20% off is still waiting. You haven't claimed your welcome savings yet. Upgrade your everyday comfort before your code expires.", height: 977 })}
      <tr>
        <td bgcolor="#e45d29" background="${REMINDER_IMG}/gap.jpg" style="padding:15px 68px 14px 68px;background-color:#e45d29;background-image:url('${REMINDER_IMG}/gap.jpg');background-size:100% 100%;background-repeat:no-repeat;">${codeCard({ firstName, code, href, heading: 'Use your exclusive welcome code', intro: 'Your 20% off is ready whenever you are.', note: 'Applies automatically when you tap the button, or enter the code at checkout.', daysLeft })}
        </td>
      </tr>
      ${linkedImage({ href, src: `${REMINDER_IMG}/3-bottom.jpg`, alt: "Why you'll love AeroTouch: all-day shock cushioning, targeted massage nodes, fits work boots, sneakers and daily shoes.", height: 308 })}${designedFooter({ base, unsubscribeUrl })}
    </table>`

  return { subject, html: emailShell(content) }
}

const nameOrEmpty = (firstName) => (firstName ? `${escapeHtml(firstName)}, ` : '')

const CODE_DESC = '20% off your entire order'

/**
 * Email 3 (Day 4): Testimonials. Social proof from real-use scenarios.
 */
export function buildTestimonialsEmail({ firstName, discountCode: code, unsubscribeUrl }) {
  const subject = firstName
    ? `${firstName}, see what people say after week one`
    : 'See what people say after week one'

  const content =
    header() +
    heroSection({
      title: 'Real People. Real Relief.',
      subtitle: `${nameOrEmpty(firstName)}here is what AeroTouch wearers tell us after their first week.`,
    }) +
    spacer(8) +
    trustSection([
      { text: "I'm on my feet 12 hours a day. These are the first insoles that actually held up past week two. My lower back pain is almost gone.", name: 'Sarah J.', role: 'Nurse, Verified Buyer', rating: 5 },
      { text: "The moment I put them in, the heel pain vanished. I'm back to running 20 miles a week.", name: 'Michael T.', role: 'Marathon Runner, Verified Buyer', rating: 5 },
      { text: "I was skeptical, but these genuinely changed my daily routine. Standing at my desk all day doesn't hurt anymore.", name: 'David R.', role: 'Software Engineer, Verified Buyer', rating: 5 },
      { text: 'Best money I\'ve spent on my feet. Period. The arch support is incredible.', name: 'Lisa M.', role: 'Verified Buyer', rating: 5 },
    ]) +
    divider() +
    spacer(8) +
    bodyText(`<p style="margin:0;text-align:center;">Ready to feel the difference? Your welcome code is still active:</p>`) +
    discountCode(code, { label: 'Your code', description: CODE_DESC }) +
    ctaButton('Shop AeroTouch', SITE_BASE) +
    guaranteeBanner() +
    spacer(8) +
    footer({ unsubscribeUrl, siteBaseUrl: SITE_BASE })

  return { subject, html: emailShell(content) }
}

/**
 * Email 4 (Day 7): Educational. Helpful, non-salesy content about foot support.
 */
export function buildEducationalEmail({ firstName, discountCode: code, unsubscribeUrl }) {
  const subject = 'How to tell if your shoes are working against you'

  const content =
    header() +
    heroSection({
      title: 'Foot Support 101',
      subtitle: `${nameOrEmpty(firstName)}three quick things worth knowing before you buy any insole.`,
      badge: 'Learn',
    }) +
    spacer(8) +
    bodyText(`
      <p style="margin:0 0 6px 0;font-weight:800;color:${BRAND.dark};font-size:16px;">1. Know your arch</p>
      <p style="margin:0 0 18px 0;">Wet your foot and step on a dry piece of paper. A full footprint suggests a low arch, a thin band along the outside suggests a high arch, and something in between is neutral. Different arches need different support&mdash;that is why generic foam often disappoints.</p>
      <p style="margin:0 0 6px 0;font-weight:800;color:${BRAND.dark};font-size:16px;">2. Cushioning fades, support should not</p>
      <p style="margin:0 0 18px 0;">Soft foam compresses flat within weeks. Look for a structured arch with cushioning layered on top, so comfort and support both last.</p>
      <p style="margin:0 0 6px 0;font-weight:800;color:${BRAND.dark};font-size:16px;">3. Give your feet time to adjust</p>
      <p style="margin:0 0 8px 0;">New insoles change how your weight spreads across your foot. Start with a few hours a day and build up over the first week or two.</p>
    `) +
    divider() +
    spacer(8) +
    bodyText(`<p style="margin:0 0 4px 0;font-weight:700;color:${BRAND.dark};">Quick tip for choosing your size</p>
      <p style="margin:0;">Trace the insole you are replacing, or use our size guide so it sits flat in your shoe.</p>`) +
    secondaryButton('Open the Size Guide', `${SITE_BASE}/size-guide`) +
    spacer(8) +
    bodyText(`<p style="margin:0;text-align:center;">When you are ready, your code is waiting:</p>`) +
    discountCode(code, { label: 'Your code', description: CODE_DESC }) +
    ctaButton('Find My Fit', SITE_BASE) +
    footer({ unsubscribeUrl, siteBaseUrl: SITE_BASE })

  return { subject, html: emailShell(content) }
}

/**
 * Email 5 (Day 10): The Mint Editorial. A magazine-style issue with a mint
 * palette, deliberately different from the orange promo emails.
 */
const MINT = {
  deep: '#064e3b',
  main: '#10b981',
  soft: '#ecfdf5',
  border: '#a7f3d0',
}

export function buildMintEditorialEmail({ firstName, discountCode: code, unsubscribeUrl }) {
  const subject = 'The Mint Editorial: the art of standing all day'

  const masthead = `
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td style="padding:36px 32px 28px 32px;background:${MINT.soft};text-align:center;border-bottom:3px solid ${MINT.main};">
          <p style="margin:0 0 6px 0;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${MINT.deep};font-weight:700;">Issue 01 &middot; By AeroTouch</p>
          <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:38px;font-weight:700;color:${MINT.deep};line-height:1.1;">The Mint Editorial</h1>
          <p style="margin:10px 0 0 0;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:15px;color:${BRAND.text};">Notes on comfort, movement, and feeling good on your feet.</p>
        </td>
      </tr>
    </table>`

  const feature = bodyText(`
    <p style="margin:12px 0 6px 0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${MINT.main};font-weight:700;">Feature</p>
    <h2 style="margin:0 0 12px 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:${BRAND.dark};">The Art of Standing All Day</h2>
    <p style="margin:0 0 14px 0;">${firstName ? `${escapeHtml(firstName)}, if` : 'If'} your job keeps you upright, you already know the feeling: by mid-afternoon, your feet are the loudest part of your body.</p>
    <p style="margin:0 0 14px 0;">The fix is rarely one big thing. It is a handful of small habits that add up&mdash;and the surface under your arch is the easiest one to change.</p>
  `)

  const fieldNotes = `
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
      <tr>
        <td style="padding:8px 32px;">
          <div style="padding:22px 24px;background:${MINT.soft};border:1px solid ${MINT.border};border-radius:14px;">
            <p style="margin:0 0 12px 0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${MINT.deep};font-weight:700;">Field Notes</p>
            <p style="margin:0 0 10px 0;font-size:14px;line-height:1.55;color:${BRAND.text};"><strong style="color:${BRAND.dark};">Shift your weight.</strong> Alternate feet every few minutes instead of locking both knees.</p>
            <p style="margin:0 0 10px 0;font-size:14px;line-height:1.55;color:${BRAND.text};"><strong style="color:${BRAND.dark};">Rotate your shoes.</strong> Giving shoes a day to rest keeps cushioning from wearing out unevenly.</p>
            <p style="margin:0;font-size:14px;line-height:1.55;color:${BRAND.text};"><strong style="color:${BRAND.dark};">Stretch your calves.</strong> Thirty seconds against a wall before and after a long day.</p>
          </div>
        </td>
      </tr>
    </table>`

  const pick = bodyText(`
    <p style="margin:16px 0 6px 0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${MINT.main};font-weight:700;">Pick of the Issue</p>
    <p style="margin:0 0 4px 0;font-family:Georgia,'Times New Roman',serif;font-size:20px;color:${BRAND.dark};">AeroTouch Performance Insoles</p>
    <p style="margin:0;">Targeted arch support with shock-absorbing cushioning, built to fit the shoes you already own.</p>
  `)

  const content =
    masthead +
    feature +
    spacer(4) +
    fieldNotes +
    pick +
    discountCode(code, { label: 'Reader offer', description: CODE_DESC }) +
    ctaButton('Shop the Pick', SITE_BASE) +
    footer({ unsubscribeUrl, siteBaseUrl: SITE_BASE })

  return { subject, html: emailShell(content) }
}

/**
 * Email 6 (Day 14): Founder's Words. Personal note in the founder's voice.
 * NOTE: set FOUNDER_NAME / FOUNDER_TITLE to the real founder before launch.
 */
const FOUNDER_NAME = 'The AeroTouch Founder'
const FOUNDER_TITLE = 'Founder, AeroTouch'

export function buildFoundersWordsEmail({ firstName, discountCode: code, unsubscribeUrl }) {
  const subject = 'A note from the founder of AeroTouch'

  const content =
    header() +
    bodyText(`
      <p style="margin:24px 0 16px 0;font-family:Georgia,'Times New Roman',serif;font-size:22px;color:${BRAND.dark};">${firstName ? `Hi ${escapeHtml(firstName)},` : 'Hi there,'}</p>
      <p style="margin:0 0 14px 0;">I wanted to write to you personally. When you signed up, you joined a small community of people who care about how their feet feel at the end of a long day.</p>
      <p style="margin:0 0 14px 0;">AeroTouch began with a simple frustration: most insoles feel great in the box and flat within a month. We set out to make one that holds its shape, fits real shoes, and actually earns a place in your daily routine.</p>
      <p style="margin:0 0 14px 0;">Everything we make has to pass one test&mdash;would we trust it on our own feet, all day, every day? If it does not, it does not ship.</p>
      <p style="margin:0 0 14px 0;">And if AeroTouch is not right for you, our 60-day return policy means you never have to take my word for it.</p>
      <p style="margin:0 0 4px 0;">Thank you for giving us a look.</p>
      <p style="margin:18px 0 0 0;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:20px;color:${BRAND.dark};">${escapeHtml(FOUNDER_NAME)}</p>
      <p style="margin:2px 0 0 0;font-size:13px;color:${BRAND.muted};">${escapeHtml(FOUNDER_TITLE)}</p>
    `) +
    spacer(8) +
    divider() +
    spacer(8) +
    bodyText(`<p style="margin:0;text-align:center;">P.S. Your welcome code is still yours:</p>`) +
    discountCode(code, { label: 'Your code', description: CODE_DESC }) +
    ctaButton('Try AeroTouch', SITE_BASE) +
    guaranteeBanner() +
    spacer(8) +
    footer({ unsubscribeUrl, siteBaseUrl: SITE_BASE })

  return { subject, html: emailShell(content) }
}

/**
 * Email 7 (Day 21): You forgot your code. Gentle "you left something behind" nudge.
 */
export function buildForgotCodeEmail({ firstName, discountCode: code, unsubscribeUrl, daysLeft }) {
  const days = Number.isFinite(daysLeft) && daysLeft > 0 ? daysLeft : 9
  const dayWord = days === 1 ? 'day' : 'days'
  const subject = firstName
    ? `${firstName}, you forgot something`
    : 'You forgot something'

  const content =
    header() +
    heroSection({
      title: 'You Forgot Your Code',
      subtitle: `${nameOrEmpty(firstName)}your 20% off is still unused, with ${days} ${dayWord} left.`,
      badge: 'Still yours',
    }) +
    spacer(8) +
    bodyText(`
      <p style="margin:0 0 12px 0;">No worries&mdash;it happens. Your code has not gone anywhere, and there is no minimum purchase. Just paste it in at checkout.</p>
    `) +
    discountCode(code, { label: 'Your unused code', description: `${CODE_DESC} — ${days} ${dayWord} remaining` }) +
    spacer(4) +
    ctaButton('Use My Code', SITE_BASE) +
    productShowcase({ altText: 'AeroTouch insoles' }) +
    benefitsList([
      'Targeted arch support that adapts to your foot',
      'Shock-absorbing cushioning for all-day wear',
      'Fits sneakers, work boots, and dress shoes',
    ]) +
    spacer(8) +
    guaranteeBanner() +
    spacer(8) +
    footer({ unsubscribeUrl, siteBaseUrl: SITE_BASE })

  return { subject, html: emailShell(content) }
}

/**
 * Email 8 (Day 28): Last chance. Final urgency push before the 30-day code expires.
 */
export function buildLastChanceEmail({ firstName, discountCode: code, unsubscribeUrl, daysLeft }) {
  const safeName = escapeHtml(firstName)
  const days = Number.isFinite(daysLeft) && daysLeft > 0 ? daysLeft : 2
  const dayWord = days === 1 ? 'day' : 'days'
  const subject = `Last chance: ${days} ${dayWord} left on your AeroTouch discount`

  const content =
    header() +
    heroSection({
      title: safeName ? `${safeName}, This Is Your Last Chance` : 'This Is Your Last Chance',
      subtitle: `Your 20% off expires in ${days} ${dayWord}.`,
      badge: `${days} ${dayWord.toUpperCase()} LEFT`,
    }) +
    spacer(8) +
    bodyText(`
      <p style="margin:0 0 14px 0;">This is the final reminder. Once your code expires, it is gone&mdash;we cannot extend or reissue it.</p>
      <p style="margin:0 0 4px 0;">Here it is one last time:</p>
    `) +
    discountCode(code, { label: 'Expiring soon', description: `${CODE_DESC} — ${days} ${dayWord} remaining` }) +
    spacer(4) +
    ctaButton('Use My Code Now', SITE_BASE) +
    productShowcase({ altText: 'AeroTouch insoles' }) +
    benefitsList([
      'Immediate comfort from the first step',
      'Reduces foot, knee, and lower back strain',
      'Fits any shoe style you already own',
      'Backed by our 60-day money-back guarantee',
    ]) +
    spacer(8) +
    guaranteeBanner() +
    spacer(8) +
    trustSection([
      { text: "I almost let my code expire and I'm so glad I didn't. These insoles are the real deal.", name: 'James K.', role: 'Verified Buyer', rating: 5 },
    ]) +
    footer({ unsubscribeUrl, siteBaseUrl: SITE_BASE })

  return { subject, html: emailShell(content) }
}

/**
 * Emails 2-8 of the flow (Email 1 is sent at signup). `column` is the
 * popup_discount_claims timestamp that records the send. `skipIfExpired`
 * stops sending to codes already past their expiry.
 */
export const WELCOME_SERIES_STEPS = [
  { id: 'reminder', number: 2, column: 'reminder_sent_at', daysAfterSignup: 2, build: buildReminderEmail },
  { id: 'testimonials', number: 3, column: 'testimonials_sent_at', daysAfterSignup: 4, build: buildTestimonialsEmail },
  { id: 'educational', number: 4, column: 'educational_sent_at', daysAfterSignup: 7, build: buildEducationalEmail },
  { id: 'mint_editorial', number: 5, column: 'mint_editorial_sent_at', daysAfterSignup: 10, build: buildMintEditorialEmail },
  { id: 'founders_words', number: 6, column: 'story_sent_at', daysAfterSignup: 14, build: buildFoundersWordsEmail },
  { id: 'forgot_code', number: 7, column: 'forgot_code_sent_at', daysAfterSignup: 21, skipIfExpired: true, build: buildForgotCodeEmail },
  { id: 'last_chance', number: 8, column: 'expiry_warning_sent_at', daysAfterSignup: 28, skipIfExpired: true, build: buildLastChanceEmail },
]
