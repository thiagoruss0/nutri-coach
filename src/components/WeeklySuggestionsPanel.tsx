import { useWeeklySuggestions, WeeklySuggestion } from '@/hooks/useWeeklySuggestions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lightbulb, TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WeeklySuggestionsPanelProps {
  onApplySuggestion?: (suggestion: WeeklySuggestion) => void;
}

const MACRO_LABELS = {
  protein: 'Proteína',
  carbs: 'Carboidratos',
  fat: 'Gorduras',
};

const TYPE_CONFIG = {
  increase: { icon: TrendingUp, label: 'Aumentar', color: 'text-success' },
  decrease: { icon: TrendingDown, label: 'Reduzir', color: 'text-destructive' },
  maintain: { icon: Minus, label: 'Manter', color: 'text-warning' },
};

export function WeeklySuggestionsPanel({ onApplySuggestion }: WeeklySuggestionsPanelProps) {
  const { suggestions, weeklyStats, loading, refetch } = useWeeklySuggestions();

  if (loading) {
    return (
      <Card className="animate-pulse">
        <CardContent className="h-32" />
      </Card>
    );
  }

  if (!weeklyStats || weeklyStats.totalDaysLogged < 3) {
    return (
      <Card className="border-muted">
        <CardContent className="py-6">
          <div className="flex items-center gap-3 text-muted-foreground">
            <Lightbulb className="w-5 h-5" />
            <div>
              <p className="font-medium">Dados insuficientes</p>
              <p className="text-sm">
                Registre pelo menos 3 dias de consumo para receber sugestões personalizadas.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (suggestions.length === 0) {
    return (
      <Card className="border-success/30 bg-success/5">
        <CardContent className="py-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
              <Lightbulb className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="font-medium text-success">Tudo em ordem!</p>
              <p className="text-sm text-muted-foreground">
                Seus macros estão alinhados com suas metas. Continue assim!
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <Lightbulb className="w-4 h-4 text-warning" />
            Sugestões da Semana
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={refetch} className="h-8 w-8">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Weekly Stats Summary */}
        <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-muted/50 text-sm">
          <div>
            <p className="text-muted-foreground">Dias registrados</p>
            <p className="font-medium">{weeklyStats.totalDaysLogged} dias</p>
          </div>
          <div>
            <p className="text-muted-foreground">Treinos completos</p>
            <p className="font-medium">{weeklyStats.trainingDaysCompleted}</p>
          </div>
          {weeklyStats.weightChange !== null && (
            <div className="col-span-2">
              <p className="text-muted-foreground">Variação de peso (14 dias)</p>
              <p className={cn(
                "font-medium",
                weeklyStats.weightChange > 0 ? 'text-warning' : 
                weeklyStats.weightChange < 0 ? 'text-success' : 'text-foreground'
              )}>
                {weeklyStats.weightChange > 0 ? '+' : ''}{weeklyStats.weightChange.toFixed(1)} kg
              </p>
            </div>
          )}
        </div>

        {/* Suggestions */}
        {suggestions.map((suggestion) => {
          const { icon: Icon, label, color } = TYPE_CONFIG[suggestion.type];
          
          return (
            <div
              key={suggestion.id}
              className={cn(
                'p-4 rounded-lg border',
                suggestion.priority === 'high' 
                  ? 'bg-destructive/5 border-destructive/30' 
                  : 'bg-warning/5 border-warning/30'
              )}
            >
              <div className="flex items-start gap-3">
                <Icon className={cn('w-5 h-5 flex-shrink-0 mt-0.5', color)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className={cn('font-medium text-sm', color)}>
                      {label} {MACRO_LABELS[suggestion.macro]}
                    </p>
                    {suggestion.adjustment > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-muted">
                        {suggestion.type === 'decrease' ? '-' : '+'}{suggestion.adjustment} g/kg
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {suggestion.reason}
                  </p>
                  {onApplySuggestion && suggestion.adjustment > 0 && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-2"
                      onClick={() => onApplySuggestion(suggestion)}
                    >
                      Aplicar ajuste
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
