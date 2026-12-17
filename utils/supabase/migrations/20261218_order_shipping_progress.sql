-- Manual shipping progress per order, edited from the admin app (/admin/orders)
-- and read by /api/track-order to override the status derived from Shopify.
-- A row's absence means "automatic" (use Shopify's fulfillment data).

create table if not exists order_shipping_progress (
  order_name         text primary key,            -- Shopify order name, e.g. '#1002'
  stage              text not null
                     check (stage in ('processing', 'shipped', 'out_for_delivery', 'delivered')),
  estimated_delivery text,                         -- optional free text shown to the customer
  updated_at         timestamptz not null default now()
);

-- Only the server (service role key) reads/writes this table; no public policies.
alter table order_shipping_progress enable row level security;
