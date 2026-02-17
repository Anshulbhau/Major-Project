-- Allow users to delete their own roles
CREATE POLICY IF NOT EXISTS "Users can delete their own roles"
  ON public.user_roles
  FOR DELETE
  USING (auth.uid() = user_id);

-- Optionally allow updating own roles (explicit)
CREATE POLICY IF NOT EXISTS "Users can update their own roles"
  ON public.user_roles
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
