ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_username_lowercase CHECK (username = lower(username));
