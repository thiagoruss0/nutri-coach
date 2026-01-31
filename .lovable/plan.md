
# Integrar Stripe Buy Buttons na Página de Preços

## Objetivo
Substituir o fluxo de checkout atual (edge function) pelos Stripe Buy Buttons nativos, simplificando o processo de compra e melhorando a experiência do usuário.

## Informações dos Buy Buttons

| Plano | Buy Button ID | Link |
|-------|--------------|------|
| Mensal | `buy_btn_1Svk1zFiBdUb3KTqK5iKYCXf` | - |
| Anual | `buy_btn_1SvkLDFiBdUb3KTqmbKK4xB6` | https://buy.stripe.com/cNi28r1uU7cRgBN5bx8g001 |

**Publishable Key (compartilhada):** `pk_live_51SvdAKFiBdUb3KTqq505oCLHJHg5YgmXrsi9FZio1Tc7lu7dEsOvAnkqKMGnWYeLrfEHhI5AyasxcJyiD1EvVlkM001E1R5XnJ`

## Alterações

### 1. `index.html` - Atualizar CSP e adicionar script Stripe

**CSP (Content Security Policy):**
- Adicionar `https://js.stripe.com` ao `script-src`
- Adicionar `https://*.stripe.com` ao `frame-src` (para o iframe do Buy Button)
- Adicionar `https://*.stripe.com` ao `connect-src`

**Script:**
- Adicionar o script do Stripe Buy Button no `<head>`

### 2. `src/pages/Pricing.tsx` - Usar Buy Buttons

**Mudanças:**
- Adicionar constantes com os Buy Button IDs
- Substituir o `<Button>` atual por componentes `<stripe-buy-button>`
- Remover a lógica de `handleSelectPlan` e `loadingPlan` (não mais necessários)
- Manter a lógica de `isCurrentPlan` para mostrar "Plano Atual" quando aplicável
- Para usuários já assinantes, continuar mostrando o botão desabilitado

**Estrutura do CardFooter:**
```text
┌─────────────────────────────────────┐
│  Se NÃO é plano atual:              │
│  ┌───────────────────────────────┐  │
│  │  <stripe-buy-button .../>     │  │
│  └───────────────────────────────┘  │
│                                     │
│  Se É plano atual:                  │
│  ┌───────────────────────────────┐  │
│  │  Botão "Plano Atual" disabled │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘
```

## Detalhes Técnicos

### CSP Atualizado
```
script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com;
frame-src 'self' https://*.stripe.com;
connect-src 'self' https://*.supabase.co wss://*.supabase.co https://generativelanguage.googleapis.com https://*.stripe.com;
```

### Componente stripe-buy-button
O Stripe Buy Button é um Web Component nativo que renderiza um botão de compra. No React, precisamos:
1. Declarar o tipo do componente para evitar erros de TypeScript
2. Usar o componente diretamente no JSX

### Declaração de Tipo (em Pricing.tsx ou em arquivo de tipos)
```typescript
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'stripe-buy-button': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          'buy-button-id': string;
          'publishable-key': string;
        },
        HTMLElement
      >;
    }
  }
}
```

## Benefícios
- Checkout mais rápido e nativo do Stripe
- Menos código para manter (remove dependência da edge function para checkout)
- Experiência de pagamento otimizada pelo Stripe
- Funciona para usuários não logados (podem comprar antes de criar conta)

## Considerações
- A edge function `create-checkout` continuará existindo como fallback ou para outros casos de uso
- O hook `useSubscription` continua funcionando para verificar status da assinatura
- Após o pagamento, o usuário será redirecionado conforme configurado no Stripe Dashboard
