-- Fix profiles table: ensure anonymous users cannot access
CREATE POLICY "Block anonymous access to profiles"
ON public.profiles
FOR SELECT
USING (auth.uid() IS NOT NULL AND auth.uid() = id);

-- Drop the old policy that may allow access
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

-- Fix messages table: ensure anonymous users cannot access  
CREATE POLICY "Block anonymous access to messages"
ON public.messages
FOR SELECT
USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Drop the old policy that may allow access
DROP POLICY IF EXISTS "Users can view own messages" ON public.messages;