import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { useConsumedMeals } from '@/hooks/useConsumedMeals';
import { MacroProgressBar } from './MacroProgressBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Flame, Target, TrendingUp, RefreshCw, AlertCircle, Scale, Activity } from 'lucide-react';
import { formatPtBR } from '@/utils/dateUtils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface DailyOverviewProps {
  date: string;
  consumedMealsData: ReturnType<typeof useConsumedMeals>;
}

export function DailyOverview({ date, consumedMealsData }: DailyOverviewProps) {
  const { dailyTargets, config, loading: configLoading, error, refetch } = useUserConfiguration();
  const { totalConsumed, loading: mealsLoading } = consumedMealsData;

  const isLoading = configLoading || mealsLoading;

  if (isLoading) {
    return (
      <Card className="animate-pulse">
        <CardContent className="h-64" />
      </Card>
    );
  }

  if (!dailyTargets || !config) {
    return (
      <Card className="border-destructive/30 bg-destructive/5">
        <CardContent className="py-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 mx-auto text-destructive/70" />
          <div>
            <p className="font-medium text-foreground">
              Não foi possível carregar as configurações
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
    );
  }

  const caloriesPercentage = dailyTargets.calories > 0 
    ? (totalConsumed.calories / dailyTargets.calories) * 100 
    : 0;

  const formattedDate = formatPtBR(date, "EEEE, d 'de' MMMM");

  return (
    <div className="space-y-6">
      {/* Date and Goal Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl capitalize">{formattedDate}</h2>
          <p className="text-muted-foreground">
            Objetivo: <span className={config.goal === 'CUT' ? 'text-primary font-semibold' : 'text-accent font-semibold'}>
              {config.goal === 'CUT' ? 'Perda de Gordura' : 'Ganho de Massa'}
            </span>
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted">
            <Target className="w-5 h-5 text-muted-foreground" />
            <span className="text-sm font-medium">{config.current_weight} kg</span>
          </div>
          {config.weight_source && config.weight_source !== 'manual' && (
            <span className="text-xs text-muted-foreground flex items-center gap-1 pr-1">
              {config.weight_source === 'evolution' ? (
                <Scale className="w-3 h-3" />
              ) : (
                <Activity className="w-3 h-3" />
              )}
              {config.weight_source === 'evolution' ? 'Evolução' : 'Bioimpedância'}
              {config.weight_synced_at && (
                <span className="opacity-70">
                  · {format(new Date(config.weight_synced_at), "dd/MM", { locale: ptBR })}
                </span>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Calories Card */}
      <Card className="gradient-dark text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-accent/20 blur-[60px]" />
        <CardContent className="pt-6 relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl gradient-energy flex items-center justify-center glow-accent">
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <p className="text-white/70 text-sm">Calorias Consumidas</p>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-4xl">{totalConsumed.calories.toFixed(0)}</span>
                <span className="text-white/50">/ {dailyTargets.calories.toFixed(0)} kcal</span>
              </div>
            </div>
          </div>
          
          <div className="h-3 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full gradient-energy transition-all duration-500"
              style={{ width: `${Math.min(caloriesPercentage, 100)}%` }}
            />
          </div>
          <p className="text-right text-sm text-white/60 mt-2">
            {caloriesPercentage.toFixed(0)}% do objetivo
          </p>
        </CardContent>
      </Card>

      {/* Macros Card */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 font-display text-2xl">
            <TrendingUp className="w-5 h-5 text-primary" />
            Macronutrientes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <MacroProgressBar
            label="Proteína"
            current={totalConsumed.protein}
            target={dailyTargets.protein}
            color="protein"
          />
          <MacroProgressBar
            label="Carboidratos"
            current={totalConsumed.carbs}
            target={dailyTargets.carbs}
            color="carbs"
          />
          <MacroProgressBar
            label="Gorduras"
            current={totalConsumed.fat}
            target={dailyTargets.fat}
            color="fat"
          />
        </CardContent>
      </Card>
    </div>
  );
}
