-- Per-stage notes for the admin app: shown as grey text under each step of the customer's
-- Track Your Order timeline. Shape: { "processing": "text", "shipped": "text", ... }
-- Run after 20261218_order_shipping_progress.sql.

alter table order_shipping_progress
  add column if not exists notes jsonb not null default '{}'::jsonb;
