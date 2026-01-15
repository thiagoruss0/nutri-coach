import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface BodyRecord {
  id: string;
  date: string;
  weight: number | null;
  body_fat_percentage: number | null;
  muscle_mass: number | null;
  body_water: number | null;
  protein: number | null;
  bone_mass: number | null;
  bmr: number | null;
  metabolic_age: number | null;
  visceral_fat: number | null;
  inbody_score: number | null;
  source: string | null;
}

interface UserGoals {
  phase?: string;
  target_weight?: number;
  target_body_fat?: number;
  goal_deadline?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { records, goals } = await req.json() as { records: BodyRecord[]; goals: UserGoals };

    if (!records || records.length < 2) {
      return new Response(
        JSON.stringify({ error: 'Necessário pelo menos 2 exames para análise' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Sort records by date (most recent first)
    const sortedRecords = [...records].sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    // Get first (oldest) and last (most recent) records for trend calculation
    const latestRecord = sortedRecords[0];
    const oldestRecord = sortedRecords[sortedRecords.length - 1];

    // Pre-calculate trends to help AI interpret correctly
    const fatChange = (latestRecord.body_fat_percentage && oldestRecord.body_fat_percentage)
      ? latestRecord.body_fat_percentage - oldestRecord.body_fat_percentage
      : null;
    
    const muscleChange = (latestRecord.muscle_mass && oldestRecord.muscle_mass)
      ? latestRecord.muscle_mass - oldestRecord.muscle_mass
      : null;

    // Calculate recommended daily water intake (35-40ml per kg of body weight)
    const currentWeight = latestRecord.weight || 70;
    const waterIntakeMin = (currentWeight * 0.035).toFixed(1);
    const waterIntakeMax = (currentWeight * 0.040).toFixed(1);

    // Calculate goal progress correctly
    let goalProgressPercent: number | null = null;
    if (goals?.target_weight && latestRecord.weight && oldestRecord.weight) {
      const startWeight = oldestRecord.weight;
      const currentWeightVal = latestRecord.weight;
      const targetWeight = goals.target_weight;
      
      // For CUT: losing weight (start > target)
      // For GAIN: gaining weight (target > start)
      if (goals.phase === 'CUT' && startWeight > targetWeight) {
        const totalToLose = startWeight - targetWeight;
        const lostSoFar = startWeight - currentWeightVal;
        goalProgressPercent = Math.max(0, Math.min(100, (lostSoFar / totalToLose) * 100));
      } else if (goals.phase === 'GANHO' && targetWeight > startWeight) {
        const totalToGain = targetWeight - startWeight;
        const gainedSoFar = currentWeightVal - startWeight;
        goalProgressPercent = Math.max(0, Math.min(100, (gainedSoFar / totalToGain) * 100));
      }
    }

    // Pre-calculated context data
    const contextData = {
      peso_inicial: oldestRecord.weight,
      peso_atual: latestRecord.weight,
      gordura_inicial: oldestRecord.body_fat_percentage,
      gordura_atual: latestRecord.body_fat_percentage,
      musculo_inicial: oldestRecord.muscle_mass,
      musculo_atual: latestRecord.muscle_mass,
      variacao_gordura: fatChange,
      variacao_musculo: muscleChange,
      tendencia_gordura: fatChange !== null 
        ? (fatChange < 0 ? 'DIMINUIU (improving)' : fatChange > 0 ? 'AUMENTOU (declining)' : 'ESTÁVEL (stable)')
        : 'N/A',
      tendencia_musculo: muscleChange !== null
        ? (muscleChange > 0 ? 'AUMENTOU (improving)' : muscleChange < 0 ? 'DIMINUIU (declining)' : 'ESTÁVEL (stable)')
        : 'N/A',
      agua_corporal_total_litros: latestRecord.body_water,
      recomendacao_agua_diaria: `${waterIntakeMin} a ${waterIntakeMax}L por dia`,
      progresso_meta_calculado: goalProgressPercent !== null ? goalProgressPercent.toFixed(1) + '%' : 'N/A'
    };

    // Build context for AI
    const recordsContext = sortedRecords.map(r => ({
      data: r.date,
      peso: r.weight,
      gordura_percentual: r.body_fat_percentage,
      massa_muscular: r.muscle_mass,
      agua_corporal_total: r.body_water,
      proteina: r.protein,
      massa_ossea: r.bone_mass,
      tmb: r.bmr,
      idade_metabolica: r.metabolic_age,
      gordura_visceral: r.visceral_fat,
      inbody_score: r.inbody_score,
      fonte: r.source
    }));

    const goalsContext = {
      fase: goals?.phase || 'Não definida',
      peso_alvo: goals?.target_weight || 'Não definido',
      gordura_alvo: goals?.target_body_fat || 'Não definida',
      prazo: goals?.goal_deadline || 'Não definido'
    };

    const systemPrompt = `Você é um especialista em análise de composição corporal e nutrição esportiva.
Analise os dados de bioimpedância do usuário e forneça insights personalizados.

REGRAS CRÍTICAS DE INTERPRETAÇÃO:

1. TENDÊNCIA DE GORDURA (fatTrend):
   - Se percentual de gordura DIMINUIU = "improving" (positivo, bom para saúde)
   - Se percentual de gordura AUMENTOU = "declining" (negativo, ruim)
   - Se percentual de gordura estável = "stable"
   - ATENÇÃO: Menos gordura corporal é SEMPRE melhor, independente da fase
   - USE o valor pré-calculado em tendencia_gordura como referência

2. TENDÊNCIA DE MÚSCULO (muscleTrend):
   - Se massa muscular AUMENTOU = "improving" (positivo, bom)
   - Se massa muscular DIMINUIU = "declining" (negativo, ruim)
   - Se massa muscular estável = "stable"
   - USE o valor pré-calculado em tendencia_musculo como referência

3. ÁGUA CORPORAL (hydrationStatus):
   - O valor "agua_corporal_total" é a ÁGUA CORPORAL TOTAL em litros (NÃO é ingestão diária!)
   - Valor típico: 55-65% do peso corporal (~35-45L para adulto de 60-70kg)
   - NUNCA recomende "manter acima de 40L" - isso é água corporal, não ingestão!
   - Para RECOMENDAÇÃO de ingestão diária: use 35-40ml por kg de peso corporal
   - Exemplo: pessoa de 62kg deve INGERIR ~2.2-2.5L de água POR DIA
   - USE o valor em recomendacao_agua_diaria já calculado

4. PROGRESSO DA META (goalProgress):
   - O peso_alvo é onde o usuário QUER chegar
   - Compare sempre PESO ATUAL vs PESO ALVO (não peso inicial com peso alvo)
   - Para CUT: calcule quanto falta perder para chegar ao alvo
   - Para GANHO: calcule quanto falta ganhar para chegar ao alvo
   - USE o valor pré-calculado em progresso_meta_calculado como referência
   - progressPercentage deve refletir o progresso real desde o início até agora

5. RECOMENDAÇÕES:
   - Sempre use valores de ingestão de água DIÁRIA (2-3L), não água corporal total
   - Seja específico com números baseados no peso do usuário

CONTEXTO DE FASES:
- CUT: Objetivo é perder gordura (0.25-0.75% do peso/semana é ideal)
- MANTER: Manutenção/recomposição, foco em força e consistência
- GANHO: Ganho limpo de massa (0.25-0.5 kg/semana é ideal)`;

    const userPrompt = `Analise estes dados de bioimpedância e gere insights:

DADOS PRÉ-CALCULADOS (USE ESTES VALORES):
- Peso: ${contextData.peso_inicial}kg → ${contextData.peso_atual}kg
- Gordura: ${contextData.gordura_inicial}% → ${contextData.gordura_atual}% (variação: ${contextData.variacao_gordura !== null ? contextData.variacao_gordura.toFixed(1) + '%' : 'N/A'})
- Tendência gordura: ${contextData.tendencia_gordura}
- Músculo: ${contextData.musculo_inicial}kg → ${contextData.musculo_atual}kg (variação: ${contextData.variacao_musculo !== null ? contextData.variacao_musculo.toFixed(1) + 'kg' : 'N/A'})
- Tendência músculo: ${contextData.tendencia_musculo}
- Água corporal TOTAL: ${contextData.agua_corporal_total_litros}L (isso NÃO é ingestão diária!)
- Recomendação de ingestão de água DIÁRIA: ${contextData.recomendacao_agua_diaria}
- Progresso da meta: ${contextData.progresso_meta_calculado}

HISTÓRICO COMPLETO DE EXAMES (do mais recente ao mais antigo):
${JSON.stringify(recordsContext, null, 2)}

METAS DO USUÁRIO:
${JSON.stringify(goalsContext, null, 2)}

ATENÇÃO: Use as tendências pré-calculadas acima para definir fatTrend e muscleTrend.
Gere uma análise completa usando a função analyze_body_composition.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'analyze_body_composition',
              description: 'Retorna análise estruturada da composição corporal do usuário',
              parameters: {
                type: 'object',
                properties: {
                  summary: {
                    type: 'string',
                    description: 'Resumo geral da evolução em 2-3 frases, destacando o progresso principal'
                  },
                  highlights: {
                    type: 'array',
                    description: '3-5 pontos principais da análise',
                    items: {
                      type: 'object',
                      properties: {
                        type: {
                          type: 'string',
                          enum: ['positive', 'warning', 'neutral'],
                          description: 'Tipo do destaque: positive (bom), warning (atenção), neutral (informativo)'
                        },
                        text: {
                          type: 'string',
                          description: 'Texto do destaque, máximo 100 caracteres'
                        }
                      },
                      required: ['type', 'text']
                    }
                  },
                  bodyComposition: {
                    type: 'object',
                    description: 'Análise detalhada da composição corporal',
                    properties: {
                      fatTrend: {
                        type: 'string',
                        enum: ['improving', 'stable', 'declining'],
                        description: 'Tendência da gordura corporal'
                      },
                      fatAnalysis: {
                        type: 'string',
                        description: 'Análise da evolução da gordura, incluindo taxa de mudança se possível'
                      },
                      muscleTrend: {
                        type: 'string',
                        enum: ['improving', 'stable', 'declining'],
                        description: 'Tendência da massa muscular'
                      },
                      muscleAnalysis: {
                        type: 'string',
                        description: 'Análise da evolução muscular, incluindo taxa de mudança se possível'
                      },
                      hydrationStatus: {
                        type: 'string',
                        description: 'Avaliação do nível de hidratação corporal'
                      }
                    },
                    required: ['fatTrend', 'fatAnalysis', 'muscleTrend', 'muscleAnalysis', 'hydrationStatus']
                  },
                  goalProgress: {
                    type: 'object',
                    description: 'Progresso em relação às metas definidas',
                    properties: {
                      onTrack: {
                        type: 'boolean',
                        description: 'Se o usuário está no caminho certo para atingir as metas'
                      },
                      progressPercentage: {
                        type: 'number',
                        description: 'Percentual de progresso em direção à meta (0-100), ou null se não aplicável'
                      },
                      projectedDate: {
                        type: 'string',
                        description: 'Data projetada para atingir a meta no ritmo atual (formato DD/MM/YYYY), ou null se não calculável'
                      },
                      analysis: {
                        type: 'string',
                        description: 'Análise do progresso em relação às metas'
                      }
                    },
                    required: ['onTrack', 'analysis']
                  },
                  recommendations: {
                    type: 'array',
                    description: '3-5 recomendações práticas e acionáveis',
                    items: {
                      type: 'string'
                    }
                  }
                },
                required: ['summary', 'highlights', 'bodyComposition', 'goalProgress', 'recommendations']
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'analyze_body_composition' } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Limite de requisições excedido. Tente novamente em alguns minutos.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Créditos insuficientes. Adicione créditos ao workspace.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      throw new Error('Erro ao processar análise');
    }

    const data = await response.json();
    console.log('AI response:', JSON.stringify(data, null, 2));

    // Extract tool call result
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== 'analyze_body_composition') {
      throw new Error('Resposta inválida da IA');
    }

    const analysis = JSON.parse(toolCall.function.arguments);

    return new Response(
      JSON.stringify({ analysis }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-evolution:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Erro desconhecido' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
