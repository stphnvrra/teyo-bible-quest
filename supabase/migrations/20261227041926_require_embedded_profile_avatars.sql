-- Profile photos use the existing embedded image format. Remote URLs cannot
-- be checked for size, so new values must contain the validated image bytes.
-- Existing rows were checked for remote URLs before this constraint was added.
ALTER TABLE public.profiles ADD CONSTRAINT profiles_avatar_embedded
  CHECK (avatar_url IS NULL OR avatar_url LIKE 'data:image/%');
