

## Plano: Corrigir Funcionalidade "Copiar Refeição de Outro Dia"

### Entendimento do Problema
A funcionalidade atual está invertida:
- **Atual**: Copia a refeição atual PARA outro dia (só aparece se já tem dados)
- **Esperado**: Importa uma refeição DE outro dia PARA o dia atual (deve aparecer sempre)

### Mudanças Necessárias

#### 1. Botão Sempre Visível
O botão de copiar deve aparecer em **todas as refeições**, não apenas nas que já têm dados, pois o objetivo é **buscar dados de outro dia**.

#### 2. Alterar Legenda
- De: "Copiar refeição para outro dia"
- Para: "Copiar refeição de outro dia"

#### 3. Inverter Lógica do Dialog
O dialog precisa ser ajustado para:
- **Fonte**: Selecionar uma data **anterior** e ver as refeições desse dia
- **Destino**: A refeição atual (dia e tipo já definidos)

### Arquivos a Modificar

| Arquivo | Alteração |
|---------|-----------|
| `src/components/MealCard.tsx` | Mover botão para fora da condição `hasData`, alterar title |
| `src/components/CopyMealDialog.tsx` | Inverter lógica: buscar dados de outra data para o dia atual |

---

### Alterações Detalhadas

#### `src/components/MealCard.tsx`

**Antes (linha 167-177):**
```tsx
{/* Copy Meal Button - only show if has data */}
{hasData && (
  <Button 
    variant="ghost" 
    size="sm" 
    title="Copiar refeição para outro dia"
    onClick={() => setCopyDialogOpen(true)}
  >
    <Copy className="w-4 h-4" />
  </Button>
)}
```

**Depois:**
```tsx
{/* Copy Meal Button - always visible */}
<Button 
  variant="ghost" 
  size="sm" 
  title="Copiar refeição de outro dia"
  onClick={() => setCopyDialogOpen(true)}
>
  <Copy className="w-4 h-4" />
</Button>
```

**Remover condição `consumed &&` (linhas 287-295):**
```tsx
{/* Antes: {consumed && ( */}
<CopyMealDialog
  open={copyDialogOpen}
  onOpenChange={setCopyDialogOpen}
  currentDate={date}      // Nova prop: data atual
  targetMealType={mealType}  // Renomear: tipo de refeição destino
  mealLabel={label}
  supperEnabled={supperEnabled}
  onCopyComplete={refetch}  // Nova prop: callback após copiar
/>
```

---

#### `src/components/CopyMealDialog.tsx`

Reescrever para inverter a lógica:

**Novas Props:**
```tsx
interface CopyMealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentDate: string;        // Data destino (atual)
  targetMealType: MealType;   // Tipo de refeição destino
  mealLabel: string;
  supperEnabled?: boolean;
  onCopyComplete?: () => void;
}
```

**Nova Interface:**
```
┌─────────────────────────────────────────────────────┐
│  📋 Copiar Refeição de Outro Dia            [X]    │
├─────────────────────────────────────────────────────┤
│                                                     │
│  Copiar para:                                       │
│  ┌─────────────────────────────────────────────┐   │
│  │ 📅 Terça-feira, 28 de janeiro              │   │
│  │ 🍽️ Almoço                                   │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  Buscar de qual data?                               │
│  ┌─────────────────────────────────────────────┐   │
│  │ 📅 Selecione a data                    ▼    │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  Refeição de origem:                                │
│  ┌─────────────────────────────────────────────┐   │
│  │ 🍽️ Almoço                             ▼    │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  Dados encontrados:                                 │
│  ┌─────────────────────────────────────────────┐   │
│  │ 32g P | 45g C | 12g G | 3 alimentos        │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ⚠️ Substituirá os alimentos existentes            │
│                                                     │
│        [ Cancelar ]    [ Copiar Refeição ]         │
└─────────────────────────────────────────────────────┘
```

**Nova Lógica:**
1. Usuário seleciona a **data de origem** (calendário - datas passadas)
2. Usuário seleciona o **tipo de refeição de origem** (dropdown)
3. Sistema busca os dados dessa refeição e mostra preview
4. Ao confirmar, copia os dados para a refeição atual

---

### Fluxo do Usuário

1. Usuário está no Dashboard, dia 28/jan
2. Clica no botão 📋 do **Almoço** (mesmo sem dados)
3. Dialog abre mostrando "Copiar para: Almoço de 28/jan"
4. Usuário seleciona "27 de janeiro" no calendário
5. Seleciona "Almoço" como refeição de origem
6. Sistema mostra preview: "32g P | 45g C | 12g G"
7. Clica em "Copiar Refeição"
8. Dados são copiados para o Almoço de hoje
9. Toast: "Almoço de 27/jan copiado com sucesso!"

---

### Prop Adicional no MealCard

Precisamos passar a data atual para o MealCard:

**`src/components/MealsSection.tsx`:**
```tsx
<MealCard
  key={mealType}
  mealType={mealType}
  consumed={getMealByType(mealType)}
  planned={planned}
  onSave={(macros) => handleSave(mealType, macros)}
  onEnsureMeal={() => consumedMealsData.ensureMeal(mealType)}
  supperEnabled={config.supper_enabled ?? false}
  date={date}  // Nova prop
/>
```

