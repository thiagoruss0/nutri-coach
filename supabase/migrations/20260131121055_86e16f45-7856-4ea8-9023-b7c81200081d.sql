-- Adicionar campos de suspensão na tabela profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS suspended_reason TEXT DEFAULT NULL;

-- Criar função para verificar se usuário está suspenso
CREATE OR REPLACE FUNCTION public.is_user_suspended(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = _user_id
      AND suspended_at IS NOT NULL
  )
$$;

-- Tabela de convites
CREATE TABLE IF NOT EXISTS public.invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    invited_name TEXT,
    token TEXT UNIQUE NOT NULL,
    invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    personal_message TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT now(),
    expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '7 days'),
    accepted_at TIMESTAMPTZ,
    accepted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Índice para busca por token
CREATE INDEX IF NOT EXISTS idx_invitations_token ON public.invitations(token);

-- RLS na tabela de convites
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- Admins podem gerenciar todos os convites
CREATE POLICY "Admins can manage invitations"
ON public.invitations FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Função para validar convite (usada no signup, pública via RPC)
CREATE OR REPLACE FUNCTION public.validate_invitation(_token TEXT)
RETURNS TABLE (
    email TEXT,
    invited_name TEXT,
    is_valid BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        i.email,
        i.invited_name,
        (i.status = 'pending' AND i.expires_at > now())::BOOLEAN as is_valid
    FROM public.invitations i
    WHERE i.token = _token;
END;
$$;

-- Função para marcar convite como aceito (chamada após signup)
CREATE OR REPLACE FUNCTION public.accept_invitation(_token TEXT, _user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.invitations
    SET 
        status = 'accepted',
        accepted_at = now(),
        accepted_by = _user_id
    WHERE token = _token
      AND status = 'pending'
      AND expires_at > now();
    
    RETURN FOUND;
END;
$$;