import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserConfiguration } from '@/hooks/useUserConfiguration';

interface PersonalDataSectionProps {
  config: UserConfiguration | null;
  resettingOnboarding: boolean;
  onRestartOnboarding: () => void;
}

export function PersonalDataSection({
  config,
  resettingOnboarding,
  onRestartOnboarding,
}: PersonalDataSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <User className="w-5 h-5 text-primary" />
          Dados Pessoais
        </CardTitle>
        <CardDescription>
          Seus dados usados para cálculo do TDEE
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <p className="text-xs text-muted-foreground mb-1">Gênero</p>
            <p className="font-display text-lg">
              {config?.gender === 'male' ? 'Masculino' : config?.gender === 'female' ? 'Feminino' : '-'}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <p className="text-xs text-muted-foreground mb-1">Idade</p>
            <p className="font-display text-lg">{config?.age || '-'} anos</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <p className="text-xs text-muted-foreground mb-1">Altura</p>
            <p className="font-display text-lg">{config?.height || '-'} cm</p>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 text-center">
            <p className="text-xs text-muted-foreground mb-1">Peso</p>
            <p className="font-display text-lg">{config?.current_weight || '-'} kg</p>
          </div>
        </div>
        
        <div className="pt-2">
          <Button
            variant="outline"
            onClick={onRestartOnboarding}
            disabled={resettingOnboarding}
            className="w-full sm:w-auto"
          >
            <RotateCcw className={cn("w-4 h-4 mr-2", resettingOnboarding && "animate-spin")} />
            {resettingOnboarding ? 'Redirecionando...' : 'Refazer Configuração Inicial'}
          </Button>
          <p className="text-xs text-muted-foreground mt-2">
            Refaça o wizard de configuração inicial para recalcular seu TDEE com novos dados
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
