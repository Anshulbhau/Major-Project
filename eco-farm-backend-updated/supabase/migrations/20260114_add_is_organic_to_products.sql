-- Add is_organic boolean column to products (backend copy)
ALTER TABLE IF EXISTS public.products
  ADD COLUMN IF NOT EXISTS is_organic BOOLEAN NOT NULL DEFAULT false;

-- No RLS policy changes required: existing INSERT/UPDATE policies still apply
-- Optional: create index for filtering by organic products
CREATE INDEX IF NOT EXISTS idx_products_is_organic ON public.products (is_organic);
