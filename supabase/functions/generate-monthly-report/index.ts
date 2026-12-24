import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

interface MonthlyReportRequest {
  month: string; // format 'YYYY-MM'
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: access, error: accessError } = await supabase.rpc('check_user_access', { _user_id: user.id });
    if (accessError || !access?.[0]?.has_access) {
      return new Response(JSON.stringify({ error: 'Acesso não liberado para esta conta' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { month } = await req.json() as MonthlyReportRequest;
    
    // Calculate date range for the month
    const startDate = new Date(`${month}-01`);
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];

    console.log(`Generating report for ${month}, range: ${startDateStr} to ${endDateStr}`);

    // Fetch body evolution data
    const { data: evolutionData, error: evolutionError } = await supabase
      .from('body_evolution')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', startDateStr)
      .lte('date', endDateStr)
      .order('date', { ascending: true });

    if (evolutionError) {
      console.error('Error fetching evolution:', evolutionError);
    }

    // Fetch weekly checkins
    const { data: checkinsData, error: checkinsError } = await supabase
      .from('weekly_checkins')
      .select('*')
      .eq('user_id', user.id)
      .gte('week_start', startDateStr)
      .lte('week_end', endDateStr)
      .order('week_start', { ascending: true });

    if (checkinsError) {
      console.error('Error fetching checkins:', checkinsError);
    }

    // Fetch consumed meals
    const { data: mealsData, error: mealsError } = await supabase
      .from('consumed_meals')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', startDateStr)
      .lte('date', endDateStr);

    if (mealsError) {
      console.error('Error fetching meals:', mealsError);
    }

    // Fetch user configuration
    const { data: configData, error: configError } = await supabase
      .from('user_configurations')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (configError) {
      console.error('Error fetching config:', configError);
    }

    // Calculate weight metrics
    const weights = evolutionData?.map(e => Number(e.weight)).filter(w => !isNaN(w)) || [];
    const bodyFats = evolutionData?.map(e => Number(e.body_fat_percentage)).filter(bf => !isNaN(bf) && bf > 0) || [];
    
    const weightMetrics = {
      start: weights[0] || null,
      end: weights[weights.length - 1] || null,
      change: weights.length >= 2 ? weights[weights.length - 1] - weights[0] : null,
      lowest: weights.length > 0 ? Math.min(...weights) : null,
      highest: weights.length > 0 ? Math.max(...weights) : null,
      average: weights.length > 0 ? weights.reduce((a, b) => a + b, 0) / weights.length : null,
    };

    const bodyFatMetrics = {
      start: bodyFats[0] || null,
      end: bodyFats[bodyFats.length - 1] || null,
      change: bodyFats.length >= 2 ? bodyFats[bodyFats.length - 1] - bodyFats[0] : null,
    };

    // Calculate checkin metrics
    const checkins = checkinsData || [];
    const checkinMetrics = {
      total: checkins.length,
      onTrack: checkins.filter(c => c.pace_status === 'on_track').length,
      behind: checkins.filter(c => c.pace_status === 'behind' || c.pace_status === 'significantly_behind').length,
      ahead: checkins.filter(c => c.pace_status === 'ahead').length,
      adjustments: checkins
        .filter(c => c.adjustment_applied && c.deficit_before !== c.deficit_after)
        .map(c => ({
          date: c.week_end,
          from: Number(c.deficit_before) * 100,
          to: Number(c.deficit_after) * 100,
        })),
    };

    // Calculate nutrition metrics
    const meals = mealsData || [];
    const uniqueDays = new Set(meals.map(m => m.date));
    const daysLogged = uniqueDays.size;

    // Aggregate daily totals
    const dailyTotals: Record<string, { calories: number; protein: number; carbs: number; fat: number }> = {};
    meals.forEach(meal => {
      if (!dailyTotals[meal.date]) {
        dailyTotals[meal.date] = { calories: 0, protein: 0, carbs: 0, fat: 0 };
      }
      // Calculate calories from macros: protein 4 cal/g, carbs 4 cal/g, fat 9 cal/g
      const mealCalories = Number(meal.protein_grams) * 4 + Number(meal.carbs_grams) * 4 + Number(meal.fat_grams) * 9;
      dailyTotals[meal.date].calories += mealCalories;
      dailyTotals[meal.date].protein += Number(meal.protein_grams);
      dailyTotals[meal.date].carbs += Number(meal.carbs_grams);
      dailyTotals[meal.date].fat += Number(meal.fat_grams);
    });

    const dailyValues = Object.values(dailyTotals);
    const nutritionMetrics = {
      avgCalories: dailyValues.length > 0 ? dailyValues.reduce((a, b) => a + b.calories, 0) / dailyValues.length : null,
      avgProtein: dailyValues.length > 0 ? dailyValues.reduce((a, b) => a + b.protein, 0) / dailyValues.length : null,
      avgCarbs: dailyValues.length > 0 ? dailyValues.reduce((a, b) => a + b.carbs, 0) / dailyValues.length : null,
      avgFat: dailyValues.length > 0 ? dailyValues.reduce((a, b) => a + b.fat, 0) / dailyValues.length : null,
      daysLogged,
    };

    // Calculate goal progress
    const config = configData;
    let goalProgress = null;
    let paceStatus = 'unknown';

    if (config && config.target_weight && weightMetrics.start && weightMetrics.end) {
      const totalToLose = Math.abs(config.current_weight - config.target_weight);
      const lostSoFar = Math.abs(weightMetrics.start - weightMetrics.end);
      goalProgress = totalToLose > 0 ? Math.min(100, (lostSoFar / totalToLose) * 100) : 0;

      // Determine pace status based on checkins
      if (checkinMetrics.total > 0) {
        const onTrackPercentage = checkinMetrics.onTrack / checkinMetrics.total;
        if (onTrackPercentage >= 0.75) paceStatus = 'on_track';
        else if (onTrackPercentage >= 0.5) paceStatus = 'slightly_behind';
        else paceStatus = 'behind';
      }
    }

    // Generate AI analysis
    let aiAnalysis = {
      summary: '',
      highlights: [] as { type: string; text: string }[],
      recommendations: [] as string[],
    };

    if (lovableApiKey) {
      try {
        const monthLabel = new Date(startDate).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
        
        const systemPrompt = `Você é um especialista em análise de progresso fitness e nutrição.
Analise os dados mensais do usuário e gere um relatório completo em português brasileiro.

REGRAS:
- Seja motivador mas realista
- Compare com metas definidas quando disponíveis
- Identifique padrões positivos e áreas de melhoria
- Sugira melhorias específicas e acionáveis
- Use emojis para tornar o texto mais visual
- Mantenha o resumo conciso (2-3 frases)
- Liste 3-5 destaques (positivos ou alertas)
- Liste 2-4 recomendações práticas`;

        const userPrompt = `Gere um relatório mensal para ${monthLabel}:

EVOLUÇÃO DE PESO:
${weightMetrics.start ? `- Peso inicial: ${weightMetrics.start.toFixed(1)} kg` : '- Peso inicial: Não registrado'}
${weightMetrics.end ? `- Peso final: ${weightMetrics.end.toFixed(1)} kg` : '- Peso final: Não registrado'}
${weightMetrics.change !== null ? `- Variação: ${weightMetrics.change > 0 ? '+' : ''}${weightMetrics.change.toFixed(1)} kg` : '- Variação: N/A'}
${weightMetrics.lowest ? `- Menor peso: ${weightMetrics.lowest.toFixed(1)} kg` : ''}
${weightMetrics.highest ? `- Maior peso: ${weightMetrics.highest.toFixed(1)} kg` : ''}
${weightMetrics.average ? `- Média: ${weightMetrics.average.toFixed(1)} kg` : ''}

${bodyFatMetrics.start ? `COMPOSIÇÃO CORPORAL:
- % Gordura inicial: ${bodyFatMetrics.start.toFixed(1)}%
- % Gordura final: ${bodyFatMetrics.end?.toFixed(1) || 'N/A'}%
- Variação: ${bodyFatMetrics.change ? (bodyFatMetrics.change > 0 ? '+' : '') + bodyFatMetrics.change.toFixed(1) + '%' : 'N/A'}` : ''}

CHECK-INS SEMANAIS:
- Total: ${checkinMetrics.total}
- No ritmo: ${checkinMetrics.onTrack}
- Atrás: ${checkinMetrics.behind}
- À frente: ${checkinMetrics.ahead}
- Ajustes de déficit: ${checkinMetrics.adjustments.length}

NUTRIÇÃO (médias diárias):
${nutritionMetrics.avgCalories ? `- Calorias: ${Math.round(nutritionMetrics.avgCalories)} kcal` : '- Calorias: Não registrado'}
${nutritionMetrics.avgProtein ? `- Proteína: ${Math.round(nutritionMetrics.avgProtein)}g` : '- Proteína: N/A'}
${nutritionMetrics.avgCarbs ? `- Carboidratos: ${Math.round(nutritionMetrics.avgCarbs)}g` : '- Carboidratos: N/A'}
${nutritionMetrics.avgFat ? `- Gordura: ${Math.round(nutritionMetrics.avgFat)}g` : '- Gordura: N/A'}
- Dias registrados: ${nutritionMetrics.daysLogged}/${endDate.getDate()}

CONFIGURAÇÃO DO USUÁRIO:
- Objetivo: ${config?.goal || 'Não definido'}
${config?.target_weight ? `- Meta de peso: ${config.target_weight} kg` : ''}
${config?.deficit_percentage ? `- Déficit atual: ${(Number(config.deficit_percentage) * 100).toFixed(0)}%` : ''}

Responda usando a função generate_monthly_analysis.`;

        const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${lovableApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-3-flash-preview',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            tools: [
              {
                type: 'function',
                function: {
                  name: 'generate_monthly_analysis',
                  description: 'Gera a análise mensal estruturada',
                  parameters: {
                    type: 'object',
                    properties: {
                      summary: {
                        type: 'string',
                        description: 'Resumo conciso do mês (2-3 frases motivadoras)',
                      },
                      highlights: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            type: {
                              type: 'string',
                              enum: ['positive', 'warning', 'neutral'],
                            },
                            text: {
                              type: 'string',
                              description: 'Descrição do destaque',
                            },
                          },
                          required: ['type', 'text'],
                        },
                        description: '3-5 destaques do mês',
                      },
                      recommendations: {
                        type: 'array',
                        items: { type: 'string' },
                        description: '2-4 recomendações práticas para o próximo mês',
                      },
                    },
                    required: ['summary', 'highlights', 'recommendations'],
                  },
                },
              },
            ],
            tool_choice: { type: 'function', function: { name: 'generate_monthly_analysis' } },
          }),
        });

        if (response.ok) {
          const aiData = await response.json();
          const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
          if (toolCall?.function?.arguments) {
            const parsed = JSON.parse(toolCall.function.arguments);
            aiAnalysis = {
              summary: parsed.summary || '',
              highlights: parsed.highlights || [],
              recommendations: parsed.recommendations || [],
            };
          }
        } else {
          console.error('AI API error:', response.status, await response.text());
        }
      } catch (aiError) {
        console.error('Error generating AI analysis:', aiError);
      }
    }

    // If no AI analysis, generate basic summary
    if (!aiAnalysis.summary) {
      if (weightMetrics.change !== null) {
        const changeDirection = weightMetrics.change < 0 ? 'perdeu' : 'ganhou';
        aiAnalysis.summary = `Neste mês você ${changeDirection} ${Math.abs(weightMetrics.change).toFixed(1)} kg. `;
        if (nutritionMetrics.daysLogged > 0) {
          aiAnalysis.summary += `Você registrou suas refeições em ${nutritionMetrics.daysLogged} dias.`;
        }
      } else {
        aiAnalysis.summary = 'Dados insuficientes para gerar um resumo completo. Continue registrando seu progresso!';
      }

      // Basic highlights
      if (weightMetrics.change !== null && config?.goal === 'CUT' && weightMetrics.change < 0) {
        aiAnalysis.highlights.push({ type: 'positive', text: `Perda de peso no mês: ${Math.abs(weightMetrics.change).toFixed(1)} kg` });
      }
      if (checkinMetrics.total > 0 && checkinMetrics.onTrack > checkinMetrics.behind) {
        aiAnalysis.highlights.push({ type: 'positive', text: `${checkinMetrics.onTrack} de ${checkinMetrics.total} check-ins no ritmo` });
      }
      if (nutritionMetrics.daysLogged > 20) {
        aiAnalysis.highlights.push({ type: 'positive', text: 'Excelente consistência no registro de refeições!' });
      }

      // Basic recommendations
      if (nutritionMetrics.daysLogged < 15) {
        aiAnalysis.recommendations.push('Tente registrar suas refeições com mais frequência');
      }
      if (checkinMetrics.total < 4) {
        aiAnalysis.recommendations.push('Faça check-ins semanais para acompanhar seu progresso');
      }
    }

    // Prepare daily data for charts
    const dailyWeightData = evolutionData?.map(e => ({
      date: e.date,
      weight: Number(e.weight),
    })).filter(d => !isNaN(d.weight)) || [];

    const dailyNutritionData = Object.entries(dailyTotals).map(([date, totals]) => ({
      date,
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein),
      carbs: Math.round(totals.carbs),
      fat: Math.round(totals.fat),
    })).sort((a, b) => a.date.localeCompare(b.date));

    // Save report to database
    const reportData = {
      user_id: user.id,
      report_month: startDateStr,
      start_weight: weightMetrics.start,
      end_weight: weightMetrics.end,
      weight_change: weightMetrics.change,
      lowest_weight: weightMetrics.lowest,
      highest_weight: weightMetrics.highest,
      avg_weight: weightMetrics.average,
      start_body_fat: bodyFatMetrics.start,
      end_body_fat: bodyFatMetrics.end,
      body_fat_change: bodyFatMetrics.change,
      total_checkins: checkinMetrics.total,
      checkins_on_track: checkinMetrics.onTrack,
      checkins_behind: checkinMetrics.behind,
      checkins_ahead: checkinMetrics.ahead,
      deficit_adjustments: checkinMetrics.adjustments,
      total_adjustments: checkinMetrics.adjustments.length,
      avg_daily_calories: nutritionMetrics.avgCalories,
      avg_daily_protein: nutritionMetrics.avgProtein,
      avg_daily_carbs: nutritionMetrics.avgCarbs,
      avg_daily_fat: nutritionMetrics.avgFat,
      days_logged: nutritionMetrics.daysLogged,
      ai_summary: aiAnalysis.summary,
      ai_highlights: aiAnalysis.highlights,
      ai_recommendations: aiAnalysis.recommendations,
      goal_progress_percentage: goalProgress,
      pace_status: paceStatus,
      daily_weight_data: dailyWeightData,
      daily_nutrition_data: dailyNutritionData,
    };

    const { data: savedReport, error: saveError } = await supabase
      .from('monthly_reports')
      .upsert(reportData, { onConflict: 'user_id,report_month' })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving report:', saveError);
      return new Response(JSON.stringify({ error: 'Failed to save report', details: saveError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('Report generated successfully:', savedReport.id);

    return new Response(JSON.stringify(savedReport), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error generating monthly report:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
