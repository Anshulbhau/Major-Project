-- Ensure profiles RLS policies exist (safe to run multiple times)
-- This makes sure users can insert and update their own profile rows
CREATE POLICY IF NOT EXISTS "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can insert their own profile"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update their own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- NOTE: If you still see 'permission denied' after applying this, please copy the
-- console output from the browser devtools (the JSON printed by 'updateProfile error details:')
-- and share it so we can see whether the failing action is INSERT vs UPDATE and the exact PostgREST error code.
