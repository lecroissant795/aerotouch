-- Welcome series v2: 8-email flow (welcome + 7 follow-ups).
-- Existing columns are reused: reminder_sent_at (Email 2), story_sent_at (Email 6,
-- Founder's Words), expiry_warning_sent_at (Email 8, Last Chance).
-- New columns track Emails 3, 4, 5 and 7.

alter table public.popup_discount_claims
  add column if not exists testimonials_sent_at timestamptz,
  add column if not exists educational_sent_at timestamptz,
  add column if not exists mint_editorial_sent_at timestamptz,
  add column if not exists forgot_code_sent_at timestamptz;
