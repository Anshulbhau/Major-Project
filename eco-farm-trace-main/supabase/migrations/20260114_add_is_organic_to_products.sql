-- Add is_organic boolean column to products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_organic BOOLEAN NOT NULL DEFAULT false;

-- Optional: no new RLS policies needed since products INSERT/UPDATE is governed by existing policies
