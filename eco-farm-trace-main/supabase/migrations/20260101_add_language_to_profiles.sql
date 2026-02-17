-- Add language column to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'english';

-- Ensure default for existing rows
UPDATE public.profiles
  SET language = 'english'
  WHERE language IS NULL;