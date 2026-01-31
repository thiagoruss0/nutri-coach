-- Adicionar campos de assinatura na tabela profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'trial',
ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS subscription_end TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '7 days'),
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS has_lifetime_access BOOLEAN DEFAULT false;

-- Comentários explicativos
COMMENT ON COLUMN public.profiles.subscription_status IS 'Status: trial, active, canceled, expired';
COMMENT ON COLUMN public.profiles.subscription_tier IS 'Tier: monthly, annual';
COMMENT ON COLUMN public.profiles.trial_ends_at IS 'Data de expiração do trial (7 dias após cadastro)';
COMMENT ON COLUMN public.profiles.has_lifetime_access IS 'Acesso vitalício para usuários convidados';

-- Função para verificar se usuário tem acesso ao app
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

-- Atualizar função accept_invitation para conceder acesso vitalício
CREATE OR REPLACE FUNCTION public.accept_invitation(_token text, _user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Marcar convite como aceito
    UPDATE public.invitations
    SET 
        status = 'accepted',
        accepted_at = now(),
        accepted_by = _user_id
    WHERE token = _token
      AND status = 'pending'
      AND expires_at > now();
    
    -- Se o convite foi aceito, conceder acesso vitalício
    IF FOUND THEN
        UPDATE public.profiles
        SET has_lifetime_access = true
        WHERE id = _user_id;
        
        RETURN true;
    END IF;
    
    RETURN false;
END;
$$;