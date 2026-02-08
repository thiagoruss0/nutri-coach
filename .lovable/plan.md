
# Corrigir Paywall Bloqueando Admins

## Problema
Usuários com role de admin estao sendo bloqueados pelo PaywallGuard quando o trial expira. Admins devem ter acesso irrestrito ao app, independente do status de assinatura.

## Solucao

### Arquivo: `src/components/PaywallGuard.tsx`

- Importar o hook `useAdmin` 
- Verificar se o usuario e admin antes de aplicar o paywall
- Se for admin, renderizar o conteudo diretamente (bypass do paywall)

A logica ficara assim:

```text
1. Verificar loading (auth + subscription + admin)
2. Verificar se esta logado
3. Verificar suspensao
4. Se tem acesso OU e admin -> mostrar conteudo
5. Caso contrario -> mostrar paywall
```

### Detalhes Tecnicos

No `PaywallGuard.tsx`:
- Adicionar `const { isAdmin, isLoading: adminLoading } = useAdmin();`
- Incluir `adminLoading` na verificacao de loading
- Alterar a condicao de acesso de `subscription?.has_access` para `subscription?.has_access || isAdmin`
