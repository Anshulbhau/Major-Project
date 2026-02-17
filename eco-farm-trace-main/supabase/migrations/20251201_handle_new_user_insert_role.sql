-- Replace handle_new_user trigger function to automatically add user_roles and profiles from signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert minimal profile created from metadata (include optional location)
  INSERT INTO public.profiles (user_id, full_name, location)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    NULLIF(NEW.raw_user_meta_data->>'location','')
  ) ON CONFLICT (user_id) DO NOTHING;

  -- If roles array is present in metadata, insert each role
  IF (NEW.raw_user_meta_data->'roles') IS NOT NULL THEN
    BEGIN
      PERFORM (
        SELECT 1 FROM json_array_elements_text(NEW.raw_user_meta_data->'roles') AS r
      );
      FOR r IN SELECT json_array_elements_text(NEW.raw_user_meta_data->'roles') LOOP
        BEGIN
          INSERT INTO public.user_roles (user_id, role)
          VALUES (NEW.id, r::app_role)
          ON CONFLICT (user_id, role) DO NOTHING;
        EXCEPTION WHEN others THEN
          RAISE NOTICE 'Failed to insert user_roles for % role %', NEW.id, r;
        END;
      END LOOP;
    EXCEPTION WHEN others THEN
      RAISE NOTICE 'Failed to process roles array for %', NEW.id;
    END;
  ELSIF (NEW.raw_user_meta_data->>'role') IS NOT NULL THEN
    BEGIN
      INSERT INTO public.user_roles (user_id, role)
      VALUES (NEW.id, (NEW.raw_user_meta_data->>'role')::app_role)
      ON CONFLICT (user_id, role) DO NOTHING;
    EXCEPTION WHEN others THEN
      RAISE NOTICE 'Failed to insert user_roles for %', NEW.id;
    END;
  END IF;

  RETURN NEW;
END;
$$;
