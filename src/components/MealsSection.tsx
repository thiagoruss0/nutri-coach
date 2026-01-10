import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { useConsumedMeals, MealType } from '@/hooks/useConsumedMeals';
import { MealCard } from './MealCard';
import { Skeleton } from '@/components/ui/skeleton';

interface MealsSectionProps {
  date: string;
}

const mealOrder: MealType[] = ['post_workout', 'breakfast', 'lunch', 'snack', 'dinner'];

export function MealsSection({ date }: MealsSectionProps) {
  const { mealTargets, loading: configLoading } = useUserConfiguration();
  const { getMealByType, upsertMeal, loading: mealsLoading } = useConsumedMeals(date);

  const isLoading = configLoading || mealsLoading;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h3 className="font-display text-2xl">Refeições</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      </div>
    );
  }

  if (!mealTargets) return null;

  const handleSave = async (mealType: MealType, macros: { protein: number; carbs: number; fat: number }) => {
    await upsertMeal(mealType, macros);
  };

  return (
    <div className="space-y-4">
      <h3 className="font-display text-2xl">Refeições</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {mealOrder.map((mealType) => (
          <MealCard
            key={mealType}
            mealType={mealType}
            consumed={getMealByType(mealType)}
            planned={mealTargets[mealType]}
            onSave={(macros) => handleSave(mealType, macros)}
          />
        ))}
      </div>
    </div>
  );
}
