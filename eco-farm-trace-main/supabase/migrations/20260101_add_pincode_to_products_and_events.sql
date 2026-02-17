-- OBSOLETE: This migration was archived and its behavior removed from active migrations.
-- Original contents moved to supabase/migrations/obsolete/
-- (No-op placeholder to keep migration ordering intact.)

/*
-- Add farm_pincode to products and pincode to product_events
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS farm_pincode TEXT;

ALTER TABLE public.product_events
  ADD COLUMN IF NOT EXISTS pincode TEXT;
*/
