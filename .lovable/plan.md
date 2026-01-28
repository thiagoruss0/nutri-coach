
## Análise do Sistema de Macros

### Resultado da Análise

Após investigação detalhada do código e banco de dados, identifiquei:

**Cálculos de Macros: CORRETOS**

Todos os cálculos estão implementados corretamente:
- Multiplicador baseado em gramas vs serving_size
- Somas de proteínas, carboidratos e gorduras
- Cálculo de calorias (P*4 + C*4 + G*9)

**Sincronização com Banco: CORRETA**

A query SQL confirmou que os dados estão salvos corretamente. O breakfast copiado de 28/jan tem:
- Proteínas: 19.6g (soma dos itens = 19.6g)
- Carboidratos: 18.9g (soma dos itens = 18.9g)  
- Gorduras: 14.5g (soma dos itens = 14.5g)

---

### Problema Identificado: Atualização da UI

O problema está no **timing do refetch** após a cópia:

1. `CopyMealDialog` salva os dados no banco
2. Chama `onCopyComplete()` que executa:
   - `refetch()` - busca items do meal antigo (ID pode ser null)
   - `onRefetchMeals()` - busca meals atualizados
3. O `refetch()` dos items é chamado **antes** do estado ter o novo `consumed.id`

O `useMealItems` usa o `consumed?.id` como dependência, mas quando a refeição é nova (não existia antes da cópia), esse ID ainda é `null` no momento do refetch.

---

### Correção Necessária

Inverter a ordem e aguardar o refetch de meals completar:

```
┌──────────────────────────────────────────────────────┐
│  Fluxo Atual (com bug)                              │
├──────────────────────────────────────────────────────┤
│  1. CopyMealDialog → upsert consumed_meals          │
│  2. CopyMealDialog → insert meal_food_items         │
│  3. onCopyComplete()                                │
│     ├── refetch() [items] ← consumed.id ainda null  │
│     └── onRefetchMeals() [meals]                    │
│  4. MealCard re-render com novo consumed.id         │
│  5. useMealItems useEffect detecta novo ID          │
│  6. Mas items já foi "refetchado" com ID errado     │
└──────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│  Fluxo Corrigido                                    │
├──────────────────────────────────────────────────────┤
│  1. CopyMealDialog → upsert consumed_meals          │
│  2. CopyMealDialog → insert meal_food_items         │
│  3. onCopyComplete()                                │
│     └── onRefetchMeals() [meals] ← primeiro!        │
│  4. MealCard re-render com novo consumed.id         │
│  5. useMealItems useEffect detecta novo ID          │
│  6. useMealItems busca items com ID correto         │
│     (reativo via useEffect, não via refetch manual) │
└──────────────────────────────────────────────────────┘
```

---

### Alterações Técnicas

**Arquivo: `src/components/MealCard.tsx`**

Remover o `refetch()` manual do `onCopyComplete` - o `useEffect` do `useMealItems` já é reativo ao `consumedMealId`:

```typescript
// Antes:
onCopyComplete={() => {
  refetch(); // Refetch items - PROBLEMA: ID pode ser inválido
  onRefetchMeals?.(); // Refetch consumed meals
}}

// Depois:
onCopyComplete={() => {
  onRefetchMeals?.(); // Refetch consumed meals
  // O useEffect do useMealItems vai reagir automaticamente
  // quando o consumed.id mudar após o re-render
}}
```

---

### Arquivos a Modificar

| Arquivo | Alteração |
|---------|-----------|
| `src/components/MealCard.tsx` | Remover `refetch()` do `onCopyComplete`, manter apenas `onRefetchMeals()` |

---

### Por Que Funciona

O `useMealItems` tem um `useEffect` que reage a mudanças no `consumedMealId`:

```typescript
useEffect(() => {
  if (!consumedMealId || !user) {
    setItems([]);
    return;
  }
  // ... fetch items
}, [consumedMealId, user?.id]); // Dependência no ID
```

Quando `onRefetchMeals()` atualiza o estado `meals`, o `MealCard` recebe um novo `consumed` via props, passando o novo `consumed.id` para `useMealItems`. O `useEffect` detecta a mudança e busca automaticamente os items corretos.

O `refetch()` manual não é necessário e estava causando uma busca com o ID antigo (ou null).
