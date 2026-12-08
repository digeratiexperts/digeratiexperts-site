-- Store checkout through Stripe (server/storeStripeCheckout.ts), off by default.
-- Additive only: store_orders is unchanged. Processor details, the buyer's
-- acceptance of the store documents and processed webhook events live in
-- their own tables.

CREATE TABLE IF NOT EXISTS store_order_payments (
  order_id varchar PRIMARY KEY REFERENCES store_orders(id) ON DELETE CASCADE,
  processor text NOT NULL,
  session_id text,
  payment_id text,
  tax_calculation_id text,
  ship_to_address jsonb,
  selection jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS store_order_payments_session_uidx
  ON store_order_payments (session_id) WHERE session_id IS NOT NULL;

-- What the buyer accepted before paying, recorded by the server (time, IP and
-- user agent come from the request, never from the browser body). Never
-- updated or deleted by the app.
CREATE TABLE IF NOT EXISTS store_order_acceptances (
  id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id varchar NOT NULL REFERENCES store_orders(id) ON DELETE CASCADE,
  agreement_key text NOT NULL,
  agreement_version text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  user_id varchar,
  ip_address text,
  user_agent text
);

CREATE UNIQUE INDEX IF NOT EXISTS store_order_acceptances_once
  ON store_order_acceptances (order_id, agreement_key);

-- Stripe event ids already handled, so a redelivered event is acknowledged
-- without running twice.
CREATE TABLE IF NOT EXISTS stripe_webhook_events (
  event_id text PRIMARY KEY,
  type text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
