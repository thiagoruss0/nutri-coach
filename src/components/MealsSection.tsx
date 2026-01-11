import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { useConsumedMeals, MealType } from '@/hooks/useConsumedMeals';
import { MealCard } from './MealCard';
import { Skeleton } from '@/components/ui/skeleton';

interface MealsSectionProps {
  date: string;
  consumedMealsData: ReturnType<typeof useConsumedMeals>;
}

export function MealsSection({ date, consumedMealsData }: MealsSectionProps) {
  const { mealTargets, config, loading: configLoading } = useUserConfiguration();
  const { getMealByType, upsertMeal, loading: mealsLoading } = consumedMealsData;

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

  if (!mealTargets || !config) return null;

  const handleSave = async (mealType: MealType, macros: { protein: number; carbs: number; fat: number }) => {
    await upsertMeal(mealType, macros);
  };

  // Build meal order based on supper_enabled
  const mealOrder: MealType[] = config.supper_enabled 
    ? ['post_workout', 'breakfast', 'lunch', 'snack', 'dinner', 'supper']
    : ['post_workout', 'breakfast', 'lunch', 'snack', 'dinner'];

  return (
    <div className="space-y-4">
      <h3 className="font-display text-2xl">Refeições</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {mealOrder.map((mealType) => {
          const planned = mealType === 'supper' 
            ? mealTargets.supper 
            : mealTargets[mealType];
          
          if (!planned) return null;

          return (
            <MealCard
              key={mealType}
              mealType={mealType}
              consumed={getMealByType(mealType)}
              planned={planned}
              onSave={(macros) => handleSave(mealType, macros)}
            />
          );
        })}
      </div>
    </div>
  );
}
