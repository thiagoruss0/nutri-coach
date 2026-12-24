import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = [
  'https://nutrisuit.lovable.app',
  'https://nutrisuit.org',
];

const isAllowedOrigin = (origin: string | null): boolean => {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (origin.endsWith('.lovable.app')) return true;
  if (origin.endsWith('.lovableproject.com')) return true;
  return false;
};

const getCorsHeaders = (origin: string | null) => {
  const allowedOrigin = isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin!,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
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
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Não autenticado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);

    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: 'Token inválido' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userId = claimsData.claims.sub;
    console.log(`[Auth] User authenticated: ${userId}`);

    const { data: access, error: accessError } = await supabase.rpc('check_user_access', { _user_id: userId });
    if (accessError || !access?.[0]?.has_access) {
      return new Response(
        JSON.stringify({ error: 'Acesso não liberado para esta conta' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { records, goals, comparisonMode = 'recent' } = await req.json() as {
      records: BodyRecord[]; 
      goals: UserGoals;
      comparisonMode?: 'recent' | 'historic';
    };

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

    // Find records with complete bioimpedance data (for proper comparison)
    const fullBioRecords = sortedRecords.filter(r => 
      r.body_fat_percentage !== null && r.muscle_mass !== null
    );

    // Get records for comparison
    const latestRecord = fullBioRecords[0] || sortedRecords[0];
    const previousRecord = fullBioRecords.length > 1 ? fullBioRecords[1] : null;
    const oldestRecord = fullBioRecords[fullBioRecords.length - 1] || sortedRecords[sortedRecords.length - 1];

    // RECENT TREND: Compare with PREVIOUS bioimpedance exam (most relevant for current progress)
    const recentFatChange = (latestRecord.body_fat_percentage !== null && previousRecord && previousRecord.body_fat_percentage !== null)
      ? latestRecord.body_fat_percentage - previousRecord.body_fat_percentage
      : null;
    
    const recentMuscleChange = (latestRecord.muscle_mass !== null && previousRecord && previousRecord.muscle_mass !== null)
      ? latestRecord.muscle_mass - previousRecord.muscle_mass
      : null;

    // HISTORIC TREND: Compare with FIRST bioimpedance exam (overall progress)
    const historicFatChange = (latestRecord.body_fat_percentage !== null && oldestRecord.body_fat_percentage !== null)
      ? latestRecord.body_fat_percentage - oldestRecord.body_fat_percentage
      : null;
    
    const historicMuscleChange = (latestRecord.muscle_mass !== null && oldestRecord.muscle_mass !== null)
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

    // Helper to format trend
    const formatFatTrend = (change: number | null) => {
      if (change === null) return 'N/A';
      if (change < 0) return 'DIMINUIU (improving)';
      if (change > 0) return 'AUMENTOU (declining)';
      return 'ESTÁVEL (stable)';
    };

    const formatMuscleTrend = (change: number | null) => {
      if (change === null) return 'N/A';
      if (change > 0) return 'AUMENTOU (improving)';
      if (change < 0) return 'DIMINUIU (declining)';
      return 'ESTÁVEL (stable)';
    };

    // Pre-calculated context data with BOTH recent and historic trends
    const contextData = {
      // Current values
      peso_atual: latestRecord.weight,
      gordura_atual: latestRecord.body_fat_percentage,
      musculo_atual: latestRecord.muscle_mass,
      
      // Previous exam data (for recent comparison)
      anterior: previousRecord ? {
        data: previousRecord.date,
        peso: previousRecord.weight,
        gordura: previousRecord.body_fat_percentage,
        musculo: previousRecord.muscle_mass,
      } : null,
      
      // First exam data (for historic comparison)
      primeiro: {
        data: oldestRecord.date,
        peso: oldestRecord.weight,
        gordura: oldestRecord.body_fat_percentage,
        musculo: oldestRecord.muscle_mass,
      },
      
      // RECENT TREND (vs previous exam) - USE THIS FOR INDICATORS
      tendencia_recente: {
        gordura_variacao: recentFatChange,
        gordura_trend: formatFatTrend(recentFatChange),
        musculo_variacao: recentMuscleChange,
        musculo_trend: formatMuscleTrend(recentMuscleChange),
      },
      
      // HISTORIC TREND (vs first exam) - USE FOR CONTEXT
      tendencia_historica: {
        gordura_variacao: historicFatChange,
        gordura_trend: formatFatTrend(historicFatChange),
        musculo_variacao: historicMuscleChange,
        musculo_trend: formatMuscleTrend(historicMuscleChange),
      },
      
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

    // Determine which trend to use based on comparison mode
    const trendToUse = comparisonMode === 'recent' ? 'RECENTE' : 'HISTÓRICA';
    const trendDescription = comparisonMode === 'recent' 
      ? 'Compara com o exame ANTERIOR (evolução imediata)'
      : 'Compara com o PRIMEIRO exame (progresso total do período)';

    const systemPrompt = `Você é um especialista em análise de composição corporal e nutrição esportiva.
Analise os dados de bioimpedância do usuário e forneça insights personalizados.

MODO DE COMPARAÇÃO SELECIONADO: ${trendToUse}
${trendDescription}

REGRAS CRÍTICAS DE INTERPRETAÇÃO:

1. TENDÊNCIA PRINCIPAL (para indicadores visuais fatTrend e muscleTrend):
   - Use a TENDÊNCIA ${trendToUse} conforme selecionado pelo usuário
   - ${comparisonMode === 'recent' 
       ? 'Use os valores de tendencia_recente para definir os indicadores'
       : 'Use os valores de tendencia_historica para definir os indicadores'}

2. TENDÊNCIA DE GORDURA (fatTrend):
   - Se gordura DIMINUIU = "improving" (positivo, verde)
   - Se gordura AUMENTOU = "declining" (negativo, vermelho)
   - Se estável = "stable"
   - USE o valor em tendencia_${comparisonMode === 'recent' ? 'recente' : 'historica'}.gordura_trend

3. TENDÊNCIA DE MÚSCULO (muscleTrend):
   - Se músculo AUMENTOU = "improving" (positivo, verde)
   - Se músculo DIMINUIU = "declining" (negativo, vermelho)
   - Se estável = "stable"
   - USE o valor em tendencia_${comparisonMode === 'recent' ? 'recente' : 'historica'}.musculo_trend

4. ANÁLISE TEXTUAL (fatAnalysis, muscleAnalysis):
   - Foque na comparação ${comparisonMode === 'recent' ? 'com o exame ANTERIOR' : 'com o PRIMEIRO exame'}
   - Mencione também a outra perspectiva para contexto

5. ÁGUA CORPORAL (hydrationStatus):
   - O valor "agua_corporal_total" é a ÁGUA CORPORAL TOTAL (NÃO é ingestão diária!)
   - Para RECOMENDAÇÃO de ingestão diária: use 35-40ml por kg de peso
   - USE o valor em recomendacao_agua_diaria já calculado

6. PROGRESSO DA META (goalProgress):
   - Compare PESO ATUAL vs PESO ALVO
   - USE o valor pré-calculado em progresso_meta_calculado

CONTEXTO DE FASES:
- CUT: Objetivo é perder gordura
- MANTER: Manutenção/recomposição
- GANHO: Ganho limpo de massa`;

    const userPrompt = `Analise estes dados de bioimpedância e gere insights:

=== COMPARAÇÃO COM EXAME ANTERIOR (${contextData.anterior?.data || 'N/A'}) ===
${contextData.anterior ? `
- Gordura: ${contextData.anterior.gordura}% → ${contextData.gordura_atual}% (${contextData.tendencia_recente.gordura_trend}: ${contextData.tendencia_recente.gordura_variacao !== null ? (contextData.tendencia_recente.gordura_variacao > 0 ? '+' : '') + contextData.tendencia_recente.gordura_variacao.toFixed(1) + '%' : 'N/A'})
- Músculo: ${contextData.anterior.musculo}kg → ${contextData.musculo_atual}kg (${contextData.tendencia_recente.musculo_trend}: ${contextData.tendencia_recente.musculo_variacao !== null ? (contextData.tendencia_recente.musculo_variacao > 0 ? '+' : '') + contextData.tendencia_recente.musculo_variacao.toFixed(1) + 'kg' : 'N/A'})
` : 'Sem exame anterior para comparação'}

=== COMPARAÇÃO COM PRIMEIRO EXAME (${contextData.primeiro.data}) ===
- Gordura: ${contextData.primeiro.gordura}% → ${contextData.gordura_atual}% (${contextData.tendencia_historica.gordura_trend}: ${contextData.tendencia_historica.gordura_variacao !== null ? (contextData.tendencia_historica.gordura_variacao > 0 ? '+' : '') + contextData.tendencia_historica.gordura_variacao.toFixed(1) + '%' : 'N/A'})
- Músculo: ${contextData.primeiro.musculo}kg → ${contextData.musculo_atual}kg (${contextData.tendencia_historica.musculo_trend}: ${contextData.tendencia_historica.musculo_variacao !== null ? (contextData.tendencia_historica.musculo_variacao > 0 ? '+' : '') + contextData.tendencia_historica.musculo_variacao.toFixed(1) + 'kg' : 'N/A'})

=== DADOS ATUAIS ===
- Peso atual: ${contextData.peso_atual}kg
- Água corporal TOTAL: ${contextData.agua_corporal_total_litros}L (NÃO é ingestão diária!)
- Recomendação de ingestão de água DIÁRIA: ${contextData.recomendacao_agua_diaria}
- Progresso da meta: ${contextData.progresso_meta_calculado}

=== HISTÓRICO COMPLETO DE EXAMES ===
${JSON.stringify(recordsContext, null, 2)}

=== METAS DO USUÁRIO ===
${JSON.stringify(goalsContext, null, 2)}

MODO SELECIONADO: ${trendToUse}
- Use a TENDÊNCIA ${trendToUse} para definir fatTrend e muscleTrend
- ${comparisonMode === 'recent' 
    ? 'A análise deve focar na evolução desde o último exame'
    : 'A análise deve focar no progresso total desde o início do período'}
- Gere uma análise completa usando a função analyze_body_composition`;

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
