-- The Hub order id (ord_<n>) returned on a successful paid-order hand-off.
-- Additive: 0028 created the outbox without this column.

ALTER TABLE IF EXISTS paid_order_hub_outbox
  ADD COLUMN IF NOT EXISTS hub_order_id varchar;