-- Fix all tables to restrict access to authenticated users only

-- PROFILES TABLE
DROP POLICY IF EXISTS "Block anonymous access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Authenticated users can view own profile"
ON public.profiles FOR SELECT TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Authenticated users can insert own profile"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Authenticated users can update own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (auth.uid() = id);

-- MESSAGES TABLE
DROP POLICY IF EXISTS "Block anonymous access to messages" ON public.messages;
DROP POLICY IF EXISTS "Users can insert own messages" ON public.messages;
DROP POLICY IF EXISTS "Users can delete own messages" ON public.messages;

CREATE POLICY "Authenticated users can view own messages"
ON public.messages FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert own messages"
ON public.messages FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated users can delete own messages"
ON public.messages FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- MEMORY TABLE
DROP POLICY IF EXISTS "Users can view own memory" ON public.memory;
DROP POLICY IF EXISTS "Users can insert own memory" ON public.memory;
DROP POLICY IF EXISTS "Users can delete own memory" ON public.memory;

CREATE POLICY "Authenticated users can view own memory"
ON public.memory FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert own memory"
ON public.memory FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated users can delete own memory"
ON public.memory FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- IMAGES TABLE
DROP POLICY IF EXISTS "Users can view own images" ON public.images;
DROP POLICY IF EXISTS "Users can insert own images" ON public.images;
DROP POLICY IF EXISTS "Users can update own images" ON public.images;

CREATE POLICY "Authenticated users can view own images"
ON public.images FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert own images"
ON public.images FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated users can update own images"
ON public.images FOR UPDATE TO authenticated
USING (auth.uid() = user_id);