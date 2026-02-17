-- Add QR code and chain metadata columns to products and product_events
ALTER TABLE IF EXISTS products ADD COLUMN IF NOT EXISTS qr_code text;
ALTER TABLE IF EXISTS products ADD COLUMN IF NOT EXISTS tx_hash text;
ALTER TABLE IF EXISTS products ADD COLUMN IF NOT EXISTS contract_address text;
ALTER TABLE IF EXISTS product_events ADD COLUMN IF NOT EXISTS tx_hash text;

-- Add eth_address to profiles for linking wallets to user profiles
ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS eth_address text;

-- Optional: index QR code and tx field for faster lookup
CREATE INDEX IF NOT EXISTS idx_products_qr_code ON products (qr_code);
CREATE INDEX IF NOT EXISTS idx_products_tx_hash ON products (tx_hash);

-- Optional: add a basic constraint for eth_address format (very permissive)
ALTER TABLE IF EXISTS profiles ADD COLUMN IF NOT EXISTS eth_address_lower text;
UPDATE profiles SET eth_address_lower = LOWER(eth_address) WHERE eth_address IS NOT NULL;
-- Also update the handle_new_user function to set role as provided in signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
	INSERT INTO public.profiles (user_id, full_name)
	VALUES (
		NEW.id,
		COALESCE(NEW.raw_user_meta_data->>'full_name', 'User')
	) ON CONFLICT (user_id) DO NOTHING;

	IF (NEW.raw_user_meta_data->>'role') IS NOT NULL THEN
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
CREATE INDEX IF NOT EXISTS idx_profiles_eth_address_lower ON profiles (eth_address_lower);
