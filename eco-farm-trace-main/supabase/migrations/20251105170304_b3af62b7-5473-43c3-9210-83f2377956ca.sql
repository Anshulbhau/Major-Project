-- Drop the overly permissive profiles SELECT policy
DROP POLICY "Users can view all profiles" ON public.profiles;

-- Create restrictive policy: users can only view their own profile
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = user_id);

-- Create a public view that exposes only non-sensitive fields for product journey display
CREATE VIEW public.public_profiles AS
SELECT user_id, full_name
FROM public.profiles;