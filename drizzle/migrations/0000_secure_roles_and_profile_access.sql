-- 1. Um único cargo por usuário.
-- O rebaixamento antigo só acrescentava a linha 'user' e mantinha a 'admin'.
-- Fica a linha mais recente; em empate, a de menor privilégio.
DELETE FROM public.user_roles
WHERE id IN (
  SELECT id
  FROM (
    SELECT id, row_number() OVER (
      PARTITION BY user_id
      ORDER BY created_at DESC NULLS LAST, role DESC
    ) AS rn
    FROM public.user_roles
  ) ranked
  WHERE rn > 1
);

ALTER TABLE public.user_roles
ADD CONSTRAINT user_roles_user_id_key UNIQUE (user_id);

-- 2. Conta suspensa não exerce nenhum cargo.
-- Vale para as funções admin-*, para as políticas RLS e para o useAdmin.
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  ) AND NOT public.is_user_suspended(_user_id)
$$;

-- 3. Admin também tem acesso ao app (usada pelas funções de IA).
CREATE OR REPLACE FUNCTION public.check_user_access(_user_id UUID)
RETURNS TABLE (
    has_access BOOLEAN,
    access_type TEXT,
    days_remaining INTEGER,
    subscription_tier TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    profile_record RECORD;
BEGIN
    SELECT
        p.subscription_status,
        p.subscription_tier,
        p.subscription_end,
        p.trial_ends_at,
        p.has_lifetime_access,
        p.suspended_at
    INTO profile_record
    FROM public.profiles p
    WHERE p.id = _user_id;

    -- Se não encontrou o perfil
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'no_profile'::TEXT, 0, NULL::TEXT;
        RETURN;
    END IF;

    -- Se está suspenso
    IF profile_record.suspended_at IS NOT NULL THEN
        RETURN QUERY SELECT false, 'suspended'::TEXT, 0, NULL::TEXT;
        RETURN;
    END IF;

    -- Se é admin
    IF public.has_role(_user_id, 'admin') THEN
        RETURN QUERY SELECT true, 'admin'::TEXT, 999, NULL::TEXT;
        RETURN;
    END IF;

    -- Se tem acesso vitalício (convidado)
    IF profile_record.has_lifetime_access = true THEN
        RETURN QUERY SELECT true, 'lifetime'::TEXT, 999, NULL::TEXT;
        RETURN;
    END IF;

    -- Se tem assinatura ativa
    IF profile_record.subscription_status = 'active' AND profile_record.subscription_end > now() THEN
        RETURN QUERY SELECT
            true,
            'subscription'::TEXT,
            EXTRACT(DAY FROM (profile_record.subscription_end - now()))::INTEGER,
            profile_record.subscription_tier;
        RETURN;
    END IF;

    -- Se está em trial
    IF profile_record.trial_ends_at > now() THEN
        RETURN QUERY SELECT
            true,
            'trial'::TEXT,
            EXTRACT(DAY FROM (profile_record.trial_ends_at - now()))::INTEGER,
            NULL::TEXT;
        RETURN;
    END IF;

    -- Trial expirado ou assinatura cancelada
    RETURN QUERY SELECT false, 'expired'::TEXT, 0, NULL::TEXT;
END;
$$;

-- 4. O usuário só altera nome e avatar do próprio perfil.
-- Assinatura, trial, acesso vitalício e suspensão ficam só com o service role.
-- O perfil é criado pelo trigger handle_new_user, então INSERT não é necessário.
REVOKE INSERT, UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (full_name, avatar_url) ON public.profiles TO authenticated;