import { AppHeader } from '@/components/AppHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingDown, Minus, TrendingUp, AlertTriangle, Lightbulb } from 'lucide-react';

const phases = [
  {
    id: 'CUT',
    title: 'CUT (Redução de Gordura)',
    icon: TrendingDown,
    color: 'primary',
    intention: 'Reduzir gordura corporal preservando massa magra',
    strategy: 'Déficit calórico moderado, proteína alta, carbo ajustado ao treino',
    rules: 'Perda de peso típica: 0,25–0,75% do peso/semana',
    alerts: [
      'Se carbo < 90% do alvo em dia de treino: risco de performance e perda muscular',
    ],
    adjustments: [
      'Se peso não cai por 14 dias: reduzir carbo em 0,3 g/kg ou gordura 0,1 g/kg',
      'Se força cai e fadiga sobe: aumentar carbo em dias de treino em 0,3 g/kg',
    ],
    preset: { protein: '2.2 g/kg', carbs: '2.8 g/kg', fat: '0.8 g/kg' },
  },
  {
    id: 'MANTER',
    title: 'MANTER (Manutenção/Recomposição)',
    icon: Minus,
    color: 'secondary',
    intention: 'Estabilizar peso, melhorar performance e composição lentamente',
    strategy: 'Calorias de manutenção, proteína alta, carbo estável',
    rules: 'Peso oscila; foco em força e consistência',
    alerts: [],
    adjustments: [
      'Se peso sobe >0,5%/semana: reduzir 0,2 g/kg de carbo',
      'Se peso cai >0,5%/semana: aumentar 0,2 g/kg de carbo',
    ],
    preset: { protein: '2.0 g/kg', carbs: '3.5 g/kg', fat: '0.9 g/kg' },
  },
  {
    id: 'GANHO',
    title: 'GANHO (Ganho Limpo de Massa)',
    icon: TrendingUp,
    color: 'accent',
    intention: 'Aumentar massa magra com mínimo ganho de gordura',
    strategy: 'Superávit pequeno, carbo alto, proteína adequada',
    rules: 'Ganho de peso: 0,25–0,5 kg/semana',
    alerts: [
      'Se proteína < 95% do alvo por 2 dias seguidos: avisar sobre síntese proteica',
    ],
    adjustments: [
      'Se peso não sobe por 14 dias: aumentar carbo em 0,3 g/kg',
      'Se gordura sobe rápido (+1% BF em 4 semanas): reduzir carbo em 0,3 g/kg',
    ],
    preset: { protein: '2.1 g/kg', carbs: '4.8 g/kg', fat: '0.95 g/kg' },
  },
];

export default function Phases() {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      
      <main className="container py-6 space-y-8">
        <div>
          <h1 className="font-display text-4xl">Entenda as Fases</h1>
          <p className="text-muted-foreground mt-2">
            Conheça cada fase do seu planejamento nutricional e suas estratégias
          </p>
        </div>

        <div className="space-y-6">
          {phases.map((phase) => {
            const Icon = phase.icon;
            return (
              <Card key={phase.id} className="overflow-hidden">
                <CardHeader className={`bg-${phase.color}/10 border-b`}>
                  <CardTitle className="flex items-center gap-3 font-display text-2xl">
                    <div className={`w-10 h-10 rounded-lg bg-${phase.color} flex items-center justify-center`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    {phase.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-2">
                        Intenção
                      </h4>
                      <p>{phase.intention}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-2">
                        Estratégia
                      </h4>
                      <p>{phase.strategy}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-2">
                      Regras
                    </h4>
                    <p>{phase.rules}</p>
                  </div>

                  <div className="p-4 rounded-lg bg-muted">
                    <h4 className="font-semibold text-sm mb-2">Preset Recomendado</h4>
                    <div className="flex gap-4 text-sm">
                      <span><strong className="text-protein">Proteína:</strong> {phase.preset.protein}</span>
                      <span><strong className="text-carbs">Carbo:</strong> {phase.preset.carbs}</span>
                      <span><strong className="text-fat">Gordura:</strong> {phase.preset.fat}</span>
                    </div>
                  </div>

                  {phase.alerts.length > 0 && (
                    <div className="p-4 rounded-lg bg-warning/10 border border-warning/30">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-4 h-4 text-warning" />
                        <h4 className="font-semibold text-sm text-warning">Alertas</h4>
                      </div>
                      <ul className="text-sm space-y-1">
                        {phase.alerts.map((alert, i) => (
                          <li key={i}>• {alert}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Lightbulb className="w-4 h-4 text-primary" />
                      <h4 className="font-semibold text-sm text-primary">Ajustes Semanais</h4>
                    </div>
                    <ul className="text-sm space-y-1">
                      {phase.adjustments.map((adj, i) => (
                        <li key={i}>• {adj}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}
