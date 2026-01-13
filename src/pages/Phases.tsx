import { AppHeader } from '@/components/AppHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { TrendingDown, Minus, TrendingUp, AlertTriangle, Lightbulb, BookOpen, ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface ScienceReference {
  title: string;
  source: string;
  year?: number;
}

interface MacroScience {
  range: string;
  justification: string;
  references: ScienceReference[];
}

interface PhaseScience {
  protein: MacroScience;
  carbs: MacroScience;
  fat: MacroScience;
}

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
    science: {
      protein: {
        range: '2.0–2.5 g/kg',
        justification: 'Em déficit calórico, a demanda proteica aumenta significativamente para preservar massa magra. Estudos mostram que atletas em restrição calórica necessitam de 2.3-3.1 g/kg para minimizar perda muscular, especialmente quando combinado com treino de força.',
        references: [
          { title: 'Helms ER, et al.', source: 'Int J Sport Nutr Exerc Metab', year: 2014 },
          { title: 'Morton RW, et al.', source: 'Br J Sports Med', year: 2018 },
          { title: 'Mettler S, et al.', source: 'Med Sci Sports Exerc', year: 2010 },
        ],
      },
      carbs: {
        range: '1.0–3.0 g/kg',
        justification: 'Redução moderada de carboidratos permite criar déficit calórico enquanto mantém energia suficiente para treinos de força. Carboidratos muito baixos (<1g/kg) podem prejudicar performance e recuperação, aumentando risco de catabolismo.',
        references: [
          { title: 'Helms ER, et al.', source: 'Int J Sport Nutr Exerc Metab', year: 2014 },
          { title: 'Trexler ET, et al.', source: 'J Int Soc Sports Nutr', year: 2014 },
        ],
      },
      fat: {
        range: '0.5–1.0 g/kg',
        justification: 'Consumo mínimo de gordura é essencial para manter níveis hormonais (testosterona, estrogênio) e absorção de vitaminas lipossolúveis (A, D, E, K). Gordura abaixo de 0.5g/kg por períodos prolongados pode causar disfunção hormonal.',
        references: [
          { title: 'Dorgan JF, et al.', source: 'Am J Clin Nutr', year: 1996 },
          { title: 'Volek JS, et al.', source: 'Eur J Appl Physiol', year: 1997 },
        ],
      },
    } as PhaseScience,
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
    science: {
      protein: {
        range: '1.6–2.0 g/kg',
        justification: 'Em manutenção calórica, a necessidade proteica é menor que em déficit. Estudos indicam que 1.6-2.2g/kg é suficiente para manutenção e síntese proteica muscular em atletas treinados, com benefícios marginais acima desse range.',
        references: [
          { title: 'Phillips SM, Van Loon LJ', source: 'J Sports Sci', year: 2011 },
          { title: 'Morton RW, et al.', source: 'Br J Sports Med', year: 2018 },
        ],
      },
      carbs: {
        range: '3.0–5.0 g/kg',
        justification: 'Carboidratos adequados otimizam performance no treino, reposição de glicogênio e recuperação. Para atletas de força com treinos moderados (3-5x/semana), 3-5g/kg é tipicamente suficiente.',
        references: [
          { title: 'Burke LM, et al.', source: 'J Sports Sci', year: 2011 },
          { title: 'Thomas DT, et al.', source: 'Med Sci Sports Exerc', year: 2016 },
        ],
      },
      fat: {
        range: '0.8–1.2 g/kg',
        justification: 'Gordura em níveis moderados suporta saúde hormonal, saciedade e absorção de nutrientes. Range equilibrado permite flexibilidade alimentar sem comprometer saúde ou performance.',
        references: [
          { title: 'Kerksick CM, et al.', source: 'J Int Soc Sports Nutr', year: 2018 },
          { title: 'Thomas DT, et al.', source: 'Med Sci Sports Exerc', year: 2016 },
        ],
      },
    } as PhaseScience,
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
    science: {
      protein: {
        range: '1.8–2.2 g/kg',
        justification: 'Em superávit calórico, a necessidade proteica é ligeiramente menor que em déficit pois o corpo utiliza carboidratos para poupar aminoácidos. 1.6-2.2g/kg é suficiente para maximizar síntese proteica muscular.',
        references: [
          { title: 'Iraki J, et al.', source: 'J Int Soc Sports Nutr', year: 2019 },
          { title: 'Morton RW, et al.', source: 'Br J Sports Med', year: 2018 },
        ],
      },
      carbs: {
        range: '4.0–6.0 g/kg',
        justification: 'Carboidratos elevados maximizam energia para treinos intensos, reposição de glicogênio e ambiente anabólico (via insulina). Essencial para volume de treino alto característico de fases de ganho muscular.',
        references: [
          { title: 'Slater G, Phillips SM', source: 'J Sports Sci', year: 2011 },
          { title: 'Iraki J, et al.', source: 'J Int Soc Sports Nutr', year: 2019 },
        ],
      },
      fat: {
        range: '0.8–1.3 g/kg',
        justification: 'Gordura moderada a alta fornece calorias densas para atingir superávit, suporta produção hormonal (testosterona) e permite maior variedade alimentar. Não há benefício em restringir gordura durante bulk.',
        references: [
          { title: 'Iraki J, et al.', source: 'J Int Soc Sports Nutr', year: 2019 },
          { title: 'Kerksick CM, et al.', source: 'J Int Soc Sports Nutr', year: 2018 },
        ],
      },
    } as PhaseScience,
  },
];

function ScienceSection({ science }: { science: PhaseScience }) {
  const [isOpen, setIsOpen] = useState(false);
  
  const macros = [
    { key: 'protein', label: 'Proteína', colorClass: 'text-protein', data: science.protein },
    { key: 'carbs', label: 'Carboidratos', colorClass: 'text-carbs', data: science.carbs },
    { key: 'fat', label: 'Gorduras', colorClass: 'text-fat', data: science.fat },
  ];

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger className="flex items-center gap-2 w-full p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
        <BookOpen className="w-4 h-4 text-primary" />
        <span className="font-semibold text-sm">Fundamentação Científica</span>
        <ChevronDown className={`w-4 h-4 ml-auto transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-4 space-y-4">
        {macros.map(({ key, label, colorClass, data }) => (
          <div key={key} className="p-4 rounded-lg border bg-card">
            <div className="flex items-center gap-2 mb-2">
              <span className={`font-semibold ${colorClass}`}>{label}:</span>
              <span className="text-sm font-medium">{data.range}</span>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              {data.justification}
            </p>
            <div className="flex flex-wrap gap-2">
              {data.references.map((ref, i) => (
                <span 
                  key={i} 
                  className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-primary/10 text-primary"
                >
                  <BookOpen className="w-3 h-3" />
                  {ref.title} ({ref.source}{ref.year ? `, ${ref.year}` : ''})
                </span>
              ))}
            </div>
          </div>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}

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

                  {/* Seção de Fundamentação Científica */}
                  <ScienceSection science={phase.science} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}
