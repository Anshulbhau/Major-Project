-- Update public_profiles view to include location (pincode removed)
DROP VIEW IF EXISTS public.public_profiles;

CREATE VIEW public.public_profiles 
WITH (security_invoker = true)
AS
SELECT user_id, full_name, location
FROM public.profiles;
