-- Archived: Add pincode column to profiles
-- Moved to obsolete because pincode support was removed across the app
-- Original contents:
-- Add pincode column to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS pincode TEXT;

-- Ensure RLS policies still apply (no change required)
