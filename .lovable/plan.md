

## Plano: Expandir Funcionalidade de Copiar Refeição

### Situação Atual
O `CopyMealDialog` existente permite copiar uma refeição apenas para **outra data**, mantendo o mesmo tipo de refeição (almoço → almoço em outro dia).

### Nova Funcionalidade
Expandir para permitir copiar uma refeição para:
1. **Outra refeição no mesmo dia** (almoço → jantar hoje)
2. **Outra refeição em outra data** (almoço de hoje → café da manhã de amanhã)
3. **Mesma refeição em outra data** (funcionalidade atual mantida)

### Interface Proposta

```
┌─────────────────────────────────────────────────────┐
│  📋 Copiar Almoço                            [X]   │
├─────────────────────────────────────────────────────┤
│                                                     │
│  Copiando de:                                       │
│  ┌─────────────────────────────────────────────┐   │
│  │ 📅 Terça-feira, 24 de janeiro              │   │
│  │ 🍽️ Almoço                                   │   │
│  │ 32g P | 45g C | 12g G                       │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  Copiar para:                                       │
│                                                     │
│  Refeição destino:                                  │
│  ┌─────────────────────────────────────────────┐   │
│  │ 🍽️ Jantar                             ▼    │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  Data destino:                                      │
│  ┌─────────────────────────────────────────────┐   │
│  │ 📅 Selecione a data                    ▼    │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ⚠️ Substituirá os alimentos existentes no         │
│     Jantar de 25 de janeiro                         │
│                                                     │
│        [ Cancelar ]    [ Copiar Refeição ]         │
└─────────────────────────────────────────────────────┘
```

---

## Alterações Técnicas

### Arquivo: `src/components/CopyMealDialog.tsx`

**Novas Props:**
```tsx
interface CopyMealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sourceMeal: ConsumedMeal;
  mealType: MealType;
  mealLabel: string;
  availableMealTypes?: MealType[];  // Novo: lista de refeições disponíveis
  supperEnabled?: boolean;          // Novo: para saber se ceia está habilitada
}
```

**Novos Estados:**
```tsx
const [targetMealType, setTargetMealType] = useState<MealType>(mealType);
const [targetDate, setTargetDate] = useState<Date | undefined>(undefined);
```

**Nova UI:**
1. Adicionar um `Select` para escolher a refeição destino
2. Manter o seletor de data (permitindo a mesma data apenas se refeição for diferente)
3. Mostrar aviso quando vai substituir dados existentes

**Lógica de Validação:**
```tsx
// Só bloqueia se for mesma data E mesma refeição
const isSameTarget = 
  targetDateString === sourceMeal.date && 
  targetMealType === mealType;

if (isSameTarget) {
  toast.error('Selecione uma data ou refeição diferente');
  return;
}
```

**Função handleCopy Atualizada:**
```tsx
const handleCopy = async () => {
  // ... validações ...
  
  // 1. Criar ou atualizar refeição destino com o novo meal_type
  const { data: targetMeal, error: mealError } = await supabase
    .from('consumed_meals')
    .upsert({
      user_id: user.id,
      date: targetDateString,
      meal_type: targetMealType,  // Usar targetMealType em vez de mealType
      protein_grams: sourceMeal.protein_grams,
      carbs_grams: sourceMeal.carbs_grams,
      fat_grams: sourceMeal.fat_grams,
      notes: sourceMeal.notes,
    }, {
      onConflict: 'user_id,date,meal_type',
    })
    .select()
    .single();

  // ... resto da lógica de cópia dos food items ...
};
```

---

### Arquivo: `src/components/MealCard.tsx`

Passar novas props para o CopyMealDialog:

```tsx
<CopyMealDialog
  open={copyDialogOpen}
  onOpenChange={setCopyDialogOpen}
  sourceMeal={consumed}
  mealType={mealType}
  mealLabel={label}
  supperEnabled={/* passar via props ou contexto */}
/>
```

---

### Arquivo: `src/components/MealsSection.tsx`

Passar `supperEnabled` para os MealCards (ou usar contexto).

---

## Arquivos a Modificar

| Arquivo | Alterações |
|---------|------------|
| `src/components/CopyMealDialog.tsx` | Adicionar seletor de refeição destino, ajustar validação e lógica |
| `src/components/MealCard.tsx` | Passar prop `supperEnabled` |
| `src/components/MealsSection.tsx` | Passar config para MealCard |

---

## Fluxo do Usuário

1. Clica no ícone de copiar (📋) em uma refeição com dados
2. Dialog abre mostrando os macros da refeição fonte
3. Seleciona a **refeição destino** (dropdown com todas as refeições)
4. Seleciona a **data destino** (calendário)
5. Vê aviso se vai substituir dados existentes
6. Clica em "Copiar Refeição"
7. Toast de sucesso: "Almoço copiado para Jantar de 25 de janeiro"

---

## Detalhes de Implementação

### Labels das Refeições (já existe)
```tsx
const mealLabels: Record<MealType, { label: string; icon: React.ElementType }> = {
  post_workout: { label: 'Pós-Treino', icon: Dumbbell },
  breakfast: { label: 'Café da Manhã', icon: Coffee },
  lunch: { label: 'Almoço', icon: Utensils },
  snack: { label: 'Lanche', icon: Apple },
  dinner: { label: 'Jantar', icon: Moon },
  supper: { label: 'Ceia', icon: Cookie },
};
```

### Select Component
```tsx
<Select value={targetMealType} onValueChange={(v) => setTargetMealType(v as MealType)}>
  <SelectTrigger>
    <SelectValue />
  </SelectTrigger>
  <SelectContent>
    {availableMeals.map((type) => (
      <SelectItem key={type} value={type}>
        {mealLabels[type].label}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
```

---

## Validações e Edge Cases

1. **Mesma refeição + mesma data**: Bloquear com mensagem de erro
2. **Mesma refeição + data diferente**: Permitir (funcionalidade atual)
3. **Refeição diferente + mesma data**: Permitir (novo!)
4. **Refeição diferente + data diferente**: Permitir (novo!)
5. **Ceia desabilitada**: Não mostrar ceia no dropdown se `supperEnabled = false`

