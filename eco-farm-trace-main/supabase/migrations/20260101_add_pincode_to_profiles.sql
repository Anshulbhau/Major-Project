-- OBSOLETE: This migration was archived and its behavior removed from active migrations.
-- Original contents moved to supabase/migrations/obsolete/
-- (No-op placeholder to keep migration ordering intact.)

/*
-- Add pincode column to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS pincode TEXT;

-- Ensure RLS policies still apply (no change required)
*/
