-- Keep existing HTTPS avatars and enforce the same limit on embedded images
-- for every writer, including direct authenticated profile updates.
CREATE OR REPLACE FUNCTION public.valid_profile_avatar(value text)
RETURNS boolean
LANGUAGE plpgsql IMMUTABLE STRICT
SET search_path = pg_catalog
AS $$
DECLARE
  payload text;
  image bytea;
  mime text;
BEGIN
  IF length(value) < 2048 AND value ~ '^https://[^[:space:]]+$' THEN
    RETURN true;
  END IF;
  IF length(value) > 1333360 OR value !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$' THEN
    RETURN false;
  END IF;
  mime := split_part(split_part(value, ',', 1), ';', 1);
  payload := split_part(value, ',', 2);
  IF length(payload) % 4 <> 0 THEN RETURN false; END IF;
  image := decode(payload, 'base64');
  IF octet_length(image) > 1000000 THEN RETURN false; END IF;
  RETURN CASE mime
    WHEN 'data:image/jpeg' THEN substring(image from 1 for 3) = decode('ffd8ff', 'hex')
    WHEN 'data:image/png' THEN substring(image from 1 for 8) = decode('89504e470d0a1a0a', 'hex')
    WHEN 'data:image/webp' THEN substring(image from 1 for 4) = decode('52494646', 'hex')
      AND substring(image from 9 for 4) = decode('57454250', 'hex')
    ELSE false END;
EXCEPTION WHEN invalid_parameter_value OR data_exception THEN
  RETURN false;
END;
$$;

ALTER TABLE public.profiles ADD CONSTRAINT profiles_avatar_url_valid
  CHECK (avatar_url IS NULL OR public.valid_profile_avatar(avatar_url));
