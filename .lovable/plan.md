
# Plano: Sistema Admin para SaaS

## Resumo Executivo

Implementação de um sistema completo de administração com:
- Sistema de roles seguro (admin/user)
- Painel administrativo para gestão de usuários
- Dashboard com métricas do sistema
- Moderação da base de alimentos

---

## Arquitetura do Sistema

```text
┌─────────────────────────────────────────────────────────────────┐
│                     CAMADA DE APRESENTAÇÃO                     │
├─────────────────────────────────────────────────────────────────┤
│  /admin              → AdminLayout (protegido)                 │
│  /admin/dashboard    → Métricas e visão geral                  │
│  /admin/users        → Gestão de usuários                      │
│  /admin/foods        → Moderação de alimentos                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      CAMADA DE SEGURANÇA                       │
├─────────────────────────────────────────────────────────────────┤
│  useAdmin hook       → Verifica role via has_role()            │
│  AdminGuard          → Redireciona se não for admin            │
│  Edge Functions      → Validação server-side                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      CAMADA DE DADOS                           │
├─────────────────────────────────────────────────────────────────┤
│  user_roles          → Tabela separada (segurança)             │
│  app_role enum       → 'admin' | 'user'                        │
│  has_role()          → Função SECURITY DEFINER                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Fase 1: Infraestrutura de Roles

### 1.1 Migração SQL

```sql
-- Enum de roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Tabela de roles (separada por segurança)
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'user',
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (user_id, role)
);

-- RLS na tabela de roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Função SECURITY DEFINER para verificar role (evita recursão)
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
  )
$$;

-- Políticas RLS
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage roles"
ON public.user_roles FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Trigger para criar role padrão em novos usuários
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_role
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();

-- Definir primeiro admin (seu usuário atual)
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::app_role FROM auth.users
WHERE email = 'SEU_EMAIL_AQUI'
ON CONFLICT DO NOTHING;
```

### 1.2 Arquivos a Criar

| Arquivo | Descrição |
|---------|-----------|
| `src/hooks/useAdmin.tsx` | Hook para verificar se usuário é admin |
| `src/components/admin/AdminGuard.tsx` | Componente de proteção de rotas admin |

---

## Fase 2: Painel Administrativo

### 2.1 Estrutura de Páginas

```text
src/pages/admin/
├── AdminDashboard.tsx    → Métricas gerais
├── AdminUsers.tsx        → Lista e gestão de usuários
├── AdminFoods.tsx        → Moderação de alimentos
└── AdminLayout.tsx       → Layout comum (sidebar + header)
```

### 2.2 Dashboard Admin

**Métricas exibidas:**
- Total de usuários cadastrados
- Usuários ativos (últimos 7 dias)
- Refeições registradas (hoje/semana/mês)
- Alimentos customizados pendentes de revisão
- Gráfico de crescimento de usuários

### 2.3 Gestão de Usuários

| Funcionalidade | Descrição |
|----------------|-----------|
| Listar usuários | Tabela com nome, email, data cadastro, status |
| Filtrar/Buscar | Por nome, email, data |
| Ver detalhes | Perfil completo, estatísticas de uso |
| Alterar role | Promover/rebaixar admin |
| Suspender conta | Desativar temporariamente |
| Excluir conta | Remoção completa (LGPD) |

### 2.4 Moderação de Alimentos

- Listar alimentos customizados por usuários
- Aprovar para base global
- Editar informações nutricionais
- Remover alimentos duplicados/inválidos

---

## Fase 3: Edge Functions Admin

### 3.1 Funções Necessárias

| Edge Function | Descrição |
|---------------|-----------|
| `admin-get-users` | Lista todos os usuários com métricas |
| `admin-get-metrics` | Estatísticas do sistema |
| `admin-update-user` | Atualiza role/status de usuário |
| `admin-delete-user` | Exclui usuário (reutiliza delete-account) |

### 3.2 Validação de Segurança

Todas as funções admin devem:
1. Validar JWT do usuário
2. Verificar se tem role 'admin' usando `has_role()`
3. Registrar ação em log de auditoria

```typescript
// Exemplo de validação
const { data: isAdmin } = await supabase.rpc('has_role', {
  _user_id: userId,
  _role: 'admin'
});

if (!isAdmin) {
  return new Response('Forbidden', { status: 403 });
}
```

---

## Fase 4: Interface do Usuário

### 4.1 Rotas Novas

```tsx
// App.tsx
<Route path="/admin" element={<AdminGuard><AdminLayout /></AdminGuard>}>
  <Route index element={<AdminDashboard />} />
  <Route path="users" element={<AdminUsers />} />
  <Route path="foods" element={<AdminFoods />} />
</Route>
```

### 4.2 Navegação

- Link "Admin" no header (visível apenas para admins)
- Sidebar no painel admin com menu de navegação
- Breadcrumbs para orientação

### 4.3 Componentes UI

| Componente | Uso |
|------------|-----|
| `AdminSidebar` | Menu lateral de navegação |
| `UserTable` | Tabela de usuários com ações |
| `MetricCard` | Cards de métricas no dashboard |
| `UserDetailSheet` | Sheet lateral com detalhes do usuário |
| `ConfirmActionDialog` | Confirmação de ações destrutivas |

---

## Arquivos a Criar/Modificar

### Novos Arquivos (16 arquivos)

| Arquivo | Tipo |
|---------|------|
| `src/hooks/useAdmin.tsx` | Hook |
| `src/components/admin/AdminGuard.tsx` | Componente |
| `src/components/admin/AdminSidebar.tsx` | Componente |
| `src/components/admin/MetricCard.tsx` | Componente |
| `src/components/admin/UserTable.tsx` | Componente |
| `src/components/admin/UserDetailSheet.tsx` | Componente |
| `src/pages/admin/AdminLayout.tsx` | Página |
| `src/pages/admin/AdminDashboard.tsx` | Página |
| `src/pages/admin/AdminUsers.tsx` | Página |
| `src/pages/admin/AdminFoods.tsx` | Página |
| `supabase/functions/admin-get-users/index.ts` | Edge Function |
| `supabase/functions/admin-get-metrics/index.ts` | Edge Function |
| `supabase/functions/admin-update-user/index.ts` | Edge Function |

### Arquivos Modificados (3 arquivos)

| Arquivo | Alteração |
|---------|-----------|
| `src/App.tsx` | Adicionar rotas /admin/* |
| `src/components/AppHeader.tsx` | Link Admin condicional |
| `supabase/config.toml` | Registrar novas Edge Functions |

---

## Segurança

### Princípios Aplicados

1. **Roles em tabela separada** - Não na tabela profiles (previne escalação)
2. **SECURITY DEFINER** - Função has_role() evita recursão RLS
3. **Validação dupla** - Client-side (UX) + Server-side (segurança)
4. **Sem localStorage para roles** - Sempre consulta banco
5. **Audit log** - Registrar ações administrativas

### Fluxo de Verificação

```text
Usuário acessa /admin
       │
       ▼
┌──────────────────┐
│  AdminGuard      │
│  useAdmin hook   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐     ┌──────────────┐
│  has_role()      │────▶│  user_roles  │
│  (server-side)   │     │  (tabela)    │
└────────┬─────────┘     └──────────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
  Admin    Não Admin
    │         │
    ▼         ▼
 Acesso   Redirect /
```

---

## Configuração Inicial

### Definir Primeiro Admin

Após executar a migração, você precisará definir manualmente o primeiro admin:

```sql
-- Execute no Cloud View > Run SQL
UPDATE public.user_roles 
SET role = 'admin' 
WHERE user_id = (
  SELECT id FROM auth.users 
  WHERE email = 'benaion.thiago@gmail.com'
);
```

---

## Estimativa de Implementação

| Fase | Descrição | Complexidade |
|------|-----------|--------------|
| 1 | Infraestrutura de Roles | Média |
| 2 | Painel Administrativo | Alta |
| 3 | Edge Functions | Média |
| 4 | Interface UI | Alta |

**Total estimado**: Implementação completa em múltiplas etapas.

---

## Próximos Passos

Após aprovação, implementarei na seguinte ordem:

1. Migração SQL (roles + função has_role)
2. Hook useAdmin + AdminGuard
3. Layout e páginas admin
4. Edge Functions
5. Integração e testes
