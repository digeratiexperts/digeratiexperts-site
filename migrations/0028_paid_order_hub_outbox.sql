-- Paid store orders waiting to be handed to the Intelligence Hub.
-- One row per order (order_id is the idempotency key sent to the Hub), written
-- in the same step that takes the order out of "paid", so a restart or a Hub
-- outage never loses a paid order. body is the exact JSON that is signed and
-- sent, kept byte for byte so every retry carries the same request.
--
-- status: held (hand-off switched off), pending (waiting for its next attempt),
-- delivering (claimed by a worker), delivered, failed (needs a person).

CREATE TABLE IF NOT EXISTS paid_order_hub_outbox (
  order_id varchar PRIMARY KEY,
  order_number text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('held', 'pending', 'delivering', 'delivered', 'failed')),
  body text,
  body_sha256 text,
  attempt_count integer NOT NULL DEFAULT 0,
  next_attempt_at timestamp NOT NULL DEFAULT now(),
  last_error text,
  last_http_status integer,
  hub_response jsonb,
  locked_at timestamp,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  delivered_at timestamp
);

CREATE INDEX IF NOT EXISTS paid_order_hub_outbox_due_idx
  ON paid_order_hub_outbox (status, next_attempt_at);