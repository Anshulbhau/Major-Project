-- Update handle_new_user to set language from signup metadata (default 'english')
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, location, language)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'location', '')), ''),
    COALESCE(NEW.raw_user_meta_data->>'language', 'english')
  );
  RETURN NEW;
END;
$$;