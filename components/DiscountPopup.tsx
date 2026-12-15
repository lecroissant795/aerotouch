import React, { useState, useEffect, useRef } from 'react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DUPLICATE_FALLBACK =
  'This email has already received a discount code. Please check your inbox.';

type SubmitOutcome = 'new' | 'duplicate' | null;

const SHOW_DELAY_MS = 2000;
const FADE_MS = 700;
/** How long the video plays on its own before the form fades in. */
const FORM_DELAY_MS = 2000;

export const DiscountPopup: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [emailSendStatus, setEmailSendStatus] = useState<
    'idle' | 'sending' | 'sent' | 'failed'
  >('idle');
  const [submitError, setSubmitError] = useState('');
  const [submitOutcome, setSubmitOutcome] = useState<SubmitOutcome>(null);
  const [duplicateMessage, setDuplicateMessage] = useState('');

  // `mounted` renders the banner invisibly right away so the background video
  // buffers during the 2s wait; `visible` then fades it in with no blank frame.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const dismissed = sessionStorage.getItem('discount_popup_dismissed');
    if (dismissed) return;
    setMounted(true);
    const timer = setTimeout(() => {
      if (!(window as any).__activePopup) {
        (window as any).__activePopup = 'discount';
        setVisible(true);
      } else {
        setMounted(false);
      }
    }, SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  // Let the video play on its own first, then bring in the form + overlays.
  const [formShown, setFormShown] = useState(false);
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setFormShown(true), FORM_DELAY_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  const handleClose = () => {
    setClosing(true);
    setTimeout(() => {
      setVisible(false);
      setMounted(false);
      setClosing(false);
      (window as any).__activePopup = null;
      sessionStorage.setItem('discount_popup_dismissed', '1');
      sessionStorage.setItem('discount_popup_dismissed_at', String(Date.now()));
      window.dispatchEvent(new CustomEvent('discount_popup_dismissed'));
    }, FADE_MS);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return;

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setSubmitError('Please enter a valid email address.');
      setEmailSendStatus('failed');
      return;
    }

    setEmailSendStatus('sending');
    setSubmitError('');

    try {
      const response = await fetch('/api/send-popup-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail }),
      });

      let data: Record<string, unknown> = {};
      try {
        data = (await response.json()) as Record<string, unknown>;
      } catch {
        data = {};
      }

      if (!response.ok) {
        const err =
          typeof data.error === 'string' && data.error.trim()
            ? data.error.trim()
            : 'Could not send email right now. Please try again in a moment.';
        console.error('Failed to send popup email:', response.status, err);
        setEmailSendStatus('failed');
        setSubmitError(err);
        return;
      }

      const isDuplicate = data.duplicate === true;
      setSubmitOutcome(isDuplicate ? 'duplicate' : 'new');
      if (isDuplicate) {
        const msg =
          typeof data.message === 'string' && data.message.trim()
            ? data.message.trim()
            : DUPLICATE_FALLBACK;
        setDuplicateMessage(msg);
      } else {
        setDuplicateMessage('');
      }

      setEmailSendStatus('sent');
      setSubmitted(true);

      setTimeout(() => {
        handleClose();
      }, 5000);
    } catch (err) {
      console.warn('Popup email endpoint unavailable:', err);
      setEmailSendStatus('failed');
      setSubmitError('Could not connect to email service. Please try again.');
    }
  };

  if (!mounted) return null;

  const open = visible && !closing;
  const showForm = open && formShown;


  return (
    <>
      <div
        aria-hidden={!open}
        className={`fixed inset-0 z-[9999] transition-[opacity,visibility] ease-out motion-reduce:transition-none ${open ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'}`}
        style={{ transitionDuration: `${FADE_MS}ms` }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="xmas-promo-title"
          className="relative h-[100dvh] w-full overflow-hidden bg-[#0b1a3a]"
        >
          {/* Slow settle-in zoom on the scene as the banner fades up. */}
          <div
            className={`absolute inset-0 transition-transform ease-out motion-reduce:transition-none ${open ? 'scale-100' : 'scale-105'}`}
            style={{ transitionDuration: '1400ms' }}
          >
            <ChristmasLoopVideo active={visible} />
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 md:top-6 md:right-6 z-20 w-11 h-11 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur flex items-center justify-center text-white transition-colors text-lg"
            aria-label="Close"
          >
            ✕
          </button>

          <div className="relative z-10 h-full overflow-y-auto flex items-center justify-center px-3 py-16 [@media(max-height:500px)]:!py-3">
            <div
              inert={!showForm}
              className={`w-full max-w-[760px] my-auto [container-type:inline-size] [@media(max-height:500px)]:max-w-[540px] transition-[opacity,transform] ease-out motion-reduce:transition-none ${showForm ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'}`}
              style={{ transitionDuration: `${FADE_MS}ms` }}
            >
              {/* The sign: the artwork drawn as a 9-slice border-image so the bow,
                  snow and carved corners stay intact while the plain middle band
                  stretches to fit the content (e.g. the stacked form on phones). */}
              <div className="relative" style={{ minHeight: cq(SIGN.h) }}>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 drop-shadow-[0_18px_30px_rgba(0,0,0,0.45)]"
                  style={{
                    borderStyle: 'solid',
                    borderWidth: `${cq(SIGN.top)} ${cq(SIGN.side)} ${cq(SIGN.bottom)}`,
                    borderImageSource: 'url(/images/christmas-sign.webp)',
                    borderImageSlice: `${SIGN.top} ${SIGN.side} ${SIGN.bottom} fill`,
                    borderImageRepeat: 'stretch',
                  }}
                />

                <div
                  className="relative flex flex-col items-center text-center"
                  style={{ padding: `${cq(124)} ${cq(74)} ${cq(54)}` }}
                >
                  {!submitted ? (
                    <>
                      <h3 id="xmas-promo-title" className="leading-[1.08]" style={{ fontFamily: SIGN_FONT }}>
                        <span className="flex items-center justify-center gap-[max(6px,1.4cqw)] text-[#4a1e0e] text-[length:max(19px,5.6cqw)] font-extrabold">
                          <SignFlourish />
                          Get Your
                          <SignFlourish mirrored />
                        </span>
                        <span className="block whitespace-nowrap text-[#a8141a] text-[length:max(19px,6.6cqw)] font-extrabold tracking-[-0.01em]">
                          Christmas Discount Code
                        </span>
                      </h3>
                      <p className="mt-[max(4px,1cqw)] text-[#3a2010] text-[length:max(13px,2.8cqw)] font-medium">
                        Enter your email to unlock a special holiday offer.
                      </p>

                      <form
                        onSubmit={handleSubmit}
                        className="mt-[max(12px,3cqw)] w-full flex flex-col sm:flex-row gap-[max(8px,1.4cqw)]"
                        aria-busy={emailSendStatus === 'sending'}
                      >
                        <label className="sr-only" htmlFor="xmas-email">
                          Email address
                        </label>
                        <div className="relative sm:flex-1">
                          <MailIcon className="pointer-events-none absolute left-[max(12px,2.4cqw)] top-1/2 h-[max(18px,3.4cqw)] w-[max(18px,3.4cqw)] -translate-y-1/2 text-[#5b4a42]" />
                          <input
                            id="xmas-email"
                            type="email"
                            placeholder="Enter your email address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="h-[max(46px,8.6cqw)] w-full rounded-[max(8px,1.3cqw)] border-2 border-[#7a4a2a]/60 bg-[#fdf8f1] pl-[max(40px,7.6cqw)] pr-3 text-[length:max(16px,2.5cqw)] text-[#2b1a10] placeholder:text-[#8a7b72] shadow-[inset_0_2px_3px_rgba(80,40,10,0.12)] focus:outline-none focus:border-[#a8141a] focus:ring-4 focus:ring-[#a8141a]/20 transition-[border-color,box-shadow]"
                            required
                            autoComplete="email"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={emailSendStatus === 'sending'}
                          className="h-[max(46px,8.6cqw)] sm:w-[35%] whitespace-nowrap rounded-[max(8px,1.3cqw)] border-2 border-[#7d0c11] px-4 text-white text-[length:max(16px,2.6cqw)] font-bold flex items-center justify-center gap-[max(6px,1cqw)] transition-[filter,transform] hover:brightness-110 active:translate-y-px focus:outline-none focus-visible:ring-4 focus-visible:ring-[#a8141a]/30 disabled:opacity-70 disabled:cursor-not-allowed"
                          style={{
                            background: 'linear-gradient(180deg, #e0262d 0%, #c8161e 55%, #a8111a 100%)',
                            boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.3), inset 0 -3px 0 rgba(90,5,10,0.35), 0 3px 8px -2px rgba(90,10,10,0.5)',
                          }}
                        >
                          {emailSendStatus === 'sending' ? (
                            'Sending…'
                          ) : (
                            <>
                              Get My Code
                              <ChevronIcon className="h-[max(16px,2.4cqw)] w-[max(16px,2.4cqw)]" />
                            </>
                          )}
                        </button>
                      </form>

                      {emailSendStatus === 'failed' && (
                        <p role="alert" className="mt-[max(6px,1cqw)] text-[#a8141a] text-[length:max(12px,1.9cqw)] font-semibold">
                          {submitError ||
                            'Could not send email right now. Please try again in a moment.'}
                        </p>
                      )}
                    </>
                  ) : (
                    <div className="py-[max(4px,1cqw)]">
                      <div className="text-[length:max(34px,6.5cqw)] leading-none mb-[max(6px,1.2cqw)]" aria-hidden="true">
                        🎅
                      </div>
                      <h3
                        id="xmas-promo-title"
                        className="text-[#a8141a] text-[length:max(22px,5.2cqw)] font-extrabold leading-tight"
                        style={{ fontFamily: SIGN_FONT }}
                      >
                        {submitOutcome === 'duplicate' ? 'Check your inbox' : 'Merry Christmas!'}
                      </h3>
                      <p className="mt-[max(4px,1cqw)] text-[#3a2010] text-[length:max(13px,2.5cqw)] leading-relaxed">
                        {submitOutcome === 'duplicate' ? (
                          duplicateMessage || DUPLICATE_FALLBACK
                        ) : (
                          <>
                            Your discount code is on its way to{' '}
                            <span className="font-bold">{email.trim()}</span>.
                          </>
                        )}
                      </p>
                      <p className="mt-[max(4px,0.8cqw)] text-[#6b5040] text-[length:max(12px,1.9cqw)] font-semibold">
                        Check your inbox (and spam folder) in a moment.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {!submitted && (
                <p className="mt-2 text-center text-white/85 text-[11px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                  No spam, ever. Unsubscribe anytime. By submitting you agree to our terms.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

const SIGN_FONT = "'Bitter', Georgia, 'Times New Roman', serif";

/**
 * Geometry of /images/christmas-sign.webp (850×438) in image pixels: the
 * 9-slice insets keep the bow, snow and carved corners intact; only the
 * plain band between them stretches.
 */
const SIGN = { w: 850, h: 438, top: 220, bottom: 108, side: 60 } as const;

/** Image pixels → container-query width units, so the sign scales as one. */
const cq = (px: number) => `${((px / SIGN.w) * 100).toFixed(3)}cqw`;


/** Gold line + sparkle either side of "Get Your". */
const SignFlourish: React.FC<{ mirrored?: boolean }> = ({ mirrored }) => (
  <span
    aria-hidden="true"
    className={`flex items-center gap-1 ${mirrored ? 'flex-row-reverse' : ''}`}
  >
    <span
      className="h-[2px] w-6 md:w-14 rounded-full"
      style={{
        background: `linear-gradient(${mirrored ? 'to left' : 'to right'}, rgba(214,160,60,0), #d6a03c)`,
      }}
    />
    <svg viewBox="0 0 20 20" className="h-4 w-4 md:h-5 md:w-5" fill="#e0a73b">
      <path d="M10 0 L12.2 7.8 L20 10 L12.2 12.2 L10 20 L7.8 12.2 L0 10 L7.8 7.8 Z" />
    </svg>
  </span>
);

const MailIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3.5 6.5 12 13l8.5-6.5" />
  </svg>
);


const ChevronIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="m9 5 7 7-7 7" />
  </svg>
);

/**
 * Background video. The file is pre-processed so its last frame crossfades
 * into its first (see public/videos/christmas-banner.mp4), so the native
 * `loop` attribute plays it without a visible seam. Respects reduced motion
 * by showing the poster frame only. Buffers while hidden (`active` false)
 * and starts playing from frame 0 the moment the banner appears.
 */
const ChristmasLoopVideo: React.FC<{ active: boolean }> = ({ active }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!active || reduceMotion) {
      video.pause();
      return;
    }
    video.play().catch(() => {});
  }, [active]);

  return (
    <video
      ref={videoRef}
      // Portrait screens only see ~25–45% of the 16:9 frame's width; anchor
      // near the left so the snowman and dog stay in view.
      className="absolute inset-0 h-full w-full object-cover portrait:object-[15%_50%]"
      src="/videos/christmas-banner.mp4"
      poster="/videos/christmas-banner-poster.jpg"
      loop
      muted
      playsInline
      preload="auto"
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
    />
  );
};
