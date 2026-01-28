import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { useConsumedMeals, MealType } from '@/hooks/useConsumedMeals';
import { MealCard } from './MealCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface MealsSectionProps {
  date: string;
  consumedMealsData: ReturnType<typeof useConsumedMeals>;
}

export function MealsSection({ date, consumedMealsData }: MealsSectionProps) {
  const { mealTargets, config, loading: configLoading, error, refetch } = useUserConfiguration();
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

  if (!mealTargets || !config) {
    return (
      <div className="space-y-4">
        <h3 className="font-display text-2xl">Refeições</h3>
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="py-8 text-center space-y-4">
            <AlertCircle className="w-10 h-10 mx-auto text-destructive/70" />
            <div>
              <p className="font-medium text-foreground">
                Não foi possível carregar as refeições
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {error || 'Verifique sua conexão e tente novamente'}
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => refetch()}
              className="gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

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
              onEnsureMeal={() => consumedMealsData.ensureMeal(mealType)}
              supperEnabled={config.supper_enabled ?? false}
              date={date}
              onRefetchMeals={consumedMealsData.refetch}
            />
          );
        })}
      </div>
    </div>
  );
}
