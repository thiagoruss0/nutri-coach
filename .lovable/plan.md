
# Plano: Suspensão de Contas e Sistema de Convites por Email

## Visão Geral

Implementação de duas funcionalidades administrativas:
1. **Sistema de Suspensão Temporária** - Bloquear acesso sem excluir dados
2. **Sistema de Convites por Email** - Convidar novos usuários via email

---

## Parte 1: Sistema de Suspensão de Contas

### Arquitetura

```text
┌─────────────────────────────────────────────────────────────────┐
│                    FLUXO DE SUSPENSÃO                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Admin Panel                                                    │
│       │                                                         │
│       ▼                                                         │
│  ┌─────────────┐     ┌──────────────────────┐                  │
│  │ Suspender   │────▶│ admin-update-user    │                  │
│  │ Usuário     │     │ action: 'suspend'    │                  │
│  └─────────────┘     └──────────┬───────────┘                  │
│                                 │                               │
│                                 ▼                               │
│                      ┌──────────────────────┐                  │
│                      │ profiles.suspended_at│                  │
│                      │ profiles.suspend_rsn │                  │
│                      └──────────┬───────────┘                  │
│                                 │                               │
│  Usuário tenta login           │                               │
│       │                        │                               │
│       ▼                        ▼                               │
│  ┌─────────────┐     ┌──────────────────────┐                  │
│  │ Auth.tsx    │────▶│ Verifica suspensão   │                  │
│  │ signIn()    │     │ antes de permitir    │                  │
│  └─────────────┘     └──────────────────────┘                  │
│                                 │                               │
│                      ┌─────────┴─────────┐                     │
│                      │                   │                     │
│                      ▼                   ▼                     │
│               Não Suspenso         Suspenso                    │
│                   │                    │                       │
│                   ▼                    ▼                       │
│               Acesso OK         Mensagem de Erro               │
│                                 "Conta suspensa"               │
└─────────────────────────────────────────────────────────────────┘
```

### 1.1 Migração SQL

Adicionar campos de suspensão na tabela `profiles`:

```sql
-- Adicionar campos de suspensão
ALTER TABLE public.profiles
ADD COLUMN suspended_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN suspended_reason TEXT DEFAULT NULL;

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
```

### 1.2 Atualizar Edge Function admin-update-user

Adicionar actions `suspend` e `unsuspend`:

```typescript
case 'suspend': {
  const { reason } = body;
  
  await supabase
    .from('profiles')
    .update({
      suspended_at: new Date().toISOString(),
      suspended_reason: reason || 'Conta suspensa pelo administrador'
    })
    .eq('id', userId);
    
  return { success: true, message: 'Usuário suspenso' };
}

case 'unsuspend': {
  await supabase
    .from('profiles')
    .update({
      suspended_at: null,
      suspended_reason: null
    })
    .eq('id', userId);
    
  return { success: true, message: 'Suspensão removida' };
}
```

### 1.3 Bloquear Login de Usuários Suspensos

Atualizar `useAuth.tsx` para verificar suspensão após login:

```typescript
const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  
  if (!error && data.user) {
    // Verificar se está suspenso
    const { data: isSuspended } = await supabase.rpc('is_user_suspended', {
      _user_id: data.user.id
    });
    
    if (isSuspended) {
      await supabase.auth.signOut();
      return { 
        error: new Error('Sua conta foi suspensa. Entre em contato com o suporte.') 
      };
    }
  }
  
  return { error };
};
```

### 1.4 Interface Admin

Adicionar na tabela de usuários:
- Badge "Suspenso" em vermelho
- Botão para suspender/reativar
- Dialog para informar motivo da suspensão

---

## Parte 2: Sistema de Convites por Email

### Pré-requisito: Configurar RESEND_API_KEY

**IMPORTANTE**: Para enviar emails, é necessário configurar o Resend:
1. Criar conta em https://resend.com
2. Criar API key em https://resend.com/api-keys
3. Configurar domínio verificado (ou usar onboarding@resend.dev para testes)
4. Adicionar a secret `RESEND_API_KEY` no projeto

### Arquitetura

```text
┌─────────────────────────────────────────────────────────────────┐
│                    FLUXO DE CONVITES                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Admin Panel                                                    │
│       │                                                         │
│       ▼                                                         │
│  ┌─────────────────┐                                           │
│  │ Dialog Convite  │                                           │
│  │ - Email dest.   │                                           │
│  │ - Nome (opt)    │                                           │
│  │ - Mensagem (opt)│                                           │
│  └────────┬────────┘                                           │
│           │                                                     │
│           ▼                                                     │
│  ┌─────────────────────────────────────────────────────┐       │
│  │              admin-send-invite                       │       │
│  │  1. Validar admin                                   │       │
│  │  2. Gerar token único                               │       │
│  │  3. Salvar em invitations table                     │       │
│  │  4. Enviar email via Resend                         │       │
│  └────────┬────────────────────────────────────────────┘       │
│           │                                                     │
│           ▼                                                     │
│  ┌─────────────────┐     ┌──────────────────────────┐         │
│  │ Email enviado   │     │ invitations              │         │
│  │ com link:       │     │ - email                  │         │
│  │ /auth?invite=   │     │ - token                  │         │
│  │ {token}         │     │ - invited_by             │         │
│  └─────────────────┘     │ - status                 │         │
│                          │ - expires_at             │         │
│                          └──────────────────────────┘         │
│                                                                 │
│  Usuário convidado                                             │
│       │                                                         │
│       ▼                                                         │
│  ┌─────────────────┐                                           │
│  │ /auth?invite=   │                                           │
│  │ {token}         │                                           │
│  └────────┬────────┘                                           │
│           │                                                     │
│           ▼                                                     │
│  ┌─────────────────────────────────────────────────────┐       │
│  │  1. Validar token (não expirado, não usado)        │       │
│  │  2. Pré-preencher email no form de cadastro        │       │
│  │  3. Após signup, marcar invite como 'accepted'     │       │
│  └─────────────────────────────────────────────────────┘       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 2.1 Migração SQL - Tabela de Convites

```sql
CREATE TABLE public.invitations (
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
CREATE INDEX idx_invitations_token ON public.invitations(token);

-- RLS
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- Admins podem ver todos os convites
CREATE POLICY "Admins can manage invitations"
ON public.invitations FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Função para validar convite (pública, usada no signup)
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
```

### 2.2 Edge Function admin-send-invite

```typescript
// supabase/functions/admin-send-invite/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { Resend } from 'npm:resend@4.0.0';

Deno.serve(async (req) => {
  // 1. Validar admin
  // 2. Receber { email, name, message }
  // 3. Gerar token único
  // 4. Salvar na tabela invitations
  // 5. Enviar email via Resend com link de convite
  
  const resend = new Resend(Deno.env.get('RESEND_API_KEY'));
  
  const inviteUrl = `${origin}/auth?invite=${token}`;
  
  await resend.emails.send({
    from: 'NutriTrack <convites@seudominio.com>',
    to: [email],
    subject: 'Você foi convidado para o NutriTrack!',
    html: `...template com link...`
  });
});
```

### 2.3 Interface Admin - Gestão de Convites

Nova seção em AdminUsers ou página dedicada `/admin/invites`:

| Funcionalidade | Descrição |
|----------------|-----------|
| Enviar convite | Dialog com email, nome opcional, mensagem |
| Lista de convites | Tabela com status (pending/accepted/expired) |
| Reenviar convite | Para convites expirados |
| Cancelar convite | Marcar como 'cancelled' |

### 2.4 Atualizar Auth.tsx

Detectar parâmetro `?invite=` na URL:

```typescript
const [searchParams] = useSearchParams();
const inviteToken = searchParams.get('invite');

// Se tem token de convite, validar e pré-preencher email
useEffect(() => {
  if (inviteToken) {
    supabase.rpc('validate_invitation', { _token: inviteToken })
      .then(({ data }) => {
        if (data?.[0]?.is_valid) {
          setSignupEmail(data[0].email);
          setSignupName(data[0].invited_name || '');
          setActiveTab('signup');
        }
      });
  }
}, [inviteToken]);
```

---

## Arquivos a Criar/Modificar

### Novos Arquivos (4)

| Arquivo | Descrição |
|---------|-----------|
| `supabase/functions/admin-send-invite/index.ts` | Edge function para enviar convites |
| `src/components/admin/InviteUserDialog.tsx` | Dialog para enviar convite |
| `src/components/admin/InvitesTable.tsx` | Tabela de convites enviados |
| `src/pages/admin/AdminInvites.tsx` | Página de gestão de convites |

### Arquivos Modificados (7)

| Arquivo | Alteração |
|---------|-----------|
| `src/integrations/supabase/types.ts` | Novos tipos (invitations, campos profiles) |
| `supabase/functions/admin-update-user/index.ts` | Actions suspend/unsuspend |
| `supabase/functions/admin-get-users/index.ts` | Incluir status de suspensão |
| `src/hooks/useAuth.tsx` | Verificar suspensão no login |
| `src/pages/Auth.tsx` | Suporte a convites via URL |
| `src/components/admin/UserTable.tsx` | Badge de suspensão, botões de ação |
| `src/components/admin/UserDetailSheet.tsx` | Ações de suspensão |

---

## Pré-requisitos

### RESEND_API_KEY

Para o sistema de convites funcionar, será necessário:

1. **Criar conta Resend**: https://resend.com
2. **Verificar domínio** (ou usar domínio de teste): https://resend.com/domains
3. **Criar API Key**: https://resend.com/api-keys
4. **Adicionar secret** ao projeto

---

## Resumo de Segurança

| Aspecto | Implementação |
|---------|---------------|
| Suspensão | Verificada server-side após login |
| Convites | Token único com expiração de 7 dias |
| Admin only | Todas ações validam role via has_role() |
| Audit | Campos created_at, invited_by para rastreamento |

---

## Ordem de Implementação

1. Solicitar RESEND_API_KEY do usuário
2. Executar migração SQL (campos profiles + tabela invitations)
3. Atualizar admin-update-user (suspend/unsuspend)
4. Atualizar admin-get-users (incluir suspended_at)
5. Atualizar useAuth (verificar suspensão)
6. Criar admin-send-invite
7. Atualizar UI (badges, dialogs, páginas)
8. Atualizar Auth.tsx (suporte a convites)
