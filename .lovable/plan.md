
# Adicionar Link "Ver Planos" na Tela de Login

## Objetivo
Permitir que visitantes possam visualizar os planos e preços do NutriSuit antes de criar uma conta, facilitando a decisão de compra.

## Alterações

### Arquivo: `src/pages/Auth.tsx`

**1. Adicionar import do Link:**
- Importar `Link` do `react-router-dom` para navegação interna

**2. Adicionar link na seção hero (desktop):**
- Abaixo das features listadas, adicionar um botão/link "Ver planos" que leva para `/pricing`
- Estilizado com visual consistente com o design atual

**3. Adicionar link abaixo do Card (mobile e desktop):**
- Texto centralizado: "Quer conhecer nossos planos? Ver preços"
- Posicionado após o Card de autenticação para fácil acesso

## Detalhes Técnicos

```text
┌─────────────────────────────────────────────────────────────┐
│  DESKTOP                                                    │
├───────────────────────────┬─────────────────────────────────┤
│  Hero (esquerda)          │  Formulário (direita)           │
│                           │                                 │
│  • Features...            │  ┌─────────────────────────┐   │
│                           │  │  Card de Login/Signup   │   │
│  [Ver planos →] ← NOVO    │  └─────────────────────────┘   │
│                           │                                 │
│                           │  Quer conhecer nossos planos?   │
│                           │  Ver preços ← NOVO              │
└───────────────────────────┴─────────────────────────────────┘
```

O link usará o componente `Link` do React Router para navegação SPA, mantendo a experiência fluida.
