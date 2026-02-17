-- Drop the SECURITY DEFINER view
DROP VIEW public.public_profiles;

-- Recreate the view without SECURITY DEFINER (uses SECURITY INVOKER by default)
CREATE VIEW public.public_profiles 
WITH (security_invoker = true)
AS
SELECT user_id, full_name
FROM public.profiles;