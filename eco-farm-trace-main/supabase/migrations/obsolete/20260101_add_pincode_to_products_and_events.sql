-- Archived: Add farm_pincode to products and pincode to product_events
-- Moved to obsolete because pincode support was removed across the app
-- Original contents:
-- Add farm_pincode to products and pincode to product_events
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS farm_pincode TEXT;

ALTER TABLE public.product_events
  ADD COLUMN IF NOT EXISTS pincode TEXT;
