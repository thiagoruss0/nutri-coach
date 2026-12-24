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

interface VisibleChange {
  area: string;
  change: 'improved' | 'same' | 'declined';
  description: string;
}

interface AnalysisResult {
  overallAssessment: string;
  visibleChanges: VisibleChange[];
  muscleDefinition: {
    trend: 'improving' | 'stable' | 'declining';
    details: string;
  };
  bodyFatDistribution: {
    trend: 'improving' | 'stable' | 'declining';
    details: string;
  };
  postureAnalysis: string;
  confidenceLevel: 'high' | 'medium' | 'low';
  tips: string[];
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight requests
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

    const { beforeImage, afterImage, photoType, beforeData, afterData } = await req.json();

    if (!beforeImage || !afterImage) {
      return new Response(
        JSON.stringify({ error: 'Both before and after images are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      console.error('LOVABLE_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'AI service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const photoTypeLabels: Record<string, string> = {
      front: 'frontal',
      side: 'lateral',
      back: 'posterior',
    };

    const viewLabel = photoTypeLabels[photoType] || 'frontal';

    // Build context from bioimpedance data
    let bioimpedanceContext = '';
    if (beforeData && afterData) {
      bioimpedanceContext = `
Dados de bioimpedância para contexto adicional:
- ANTES (${beforeData.date}): Peso ${beforeData.weight}kg${beforeData.body_fat_percentage ? `, Gordura corporal ${beforeData.body_fat_percentage}%` : ''}${beforeData.muscle_mass ? `, Massa muscular ${beforeData.muscle_mass}kg` : ''}
- DEPOIS (${afterData.date}): Peso ${afterData.weight}kg${afterData.body_fat_percentage ? `, Gordura corporal ${afterData.body_fat_percentage}%` : ''}${afterData.muscle_mass ? `, Massa muscular ${afterData.muscle_mass}kg` : ''}
`;
    }

    const systemPrompt = `Você é um especialista em análise visual de composição corporal. Sua tarefa é analisar duas fotos de progresso corporal (antes e depois) e identificar mudanças visuais na composição corporal.

IMPORTANTE:
- Seja objetivo e baseie-se apenas no que é visualmente observável nas fotos
- NÃO faça diagnósticos médicos ou recomendações de saúde
- Mantenha um tom motivador e construtivo
- Seja específico sobre as áreas do corpo onde observa mudanças
- Considere que diferenças de iluminação, pose e distância podem afetar a percepção

Você está analisando fotos de visão ${viewLabel}.
${bioimpedanceContext}`;

    const userPrompt = `Analise estas duas fotos de progresso corporal (visão ${viewLabel}). A primeira imagem é o ANTES e a segunda é o DEPOIS. Identifique mudanças visuais na composição corporal.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-pro',
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'text', text: userPrompt },
              { type: 'image_url', image_url: { url: beforeImage } },
              { type: 'image_url', image_url: { url: afterImage } },
            ],
          },
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'analyze_body_progress',
              description: 'Retorna uma análise estruturada das mudanças visuais na composição corporal entre duas fotos.',
              parameters: {
                type: 'object',
                properties: {
                  overallAssessment: {
                    type: 'string',
                    description: 'Avaliação geral da evolução visual em 2-3 frases, destacando as mudanças mais significativas.',
                  },
                  visibleChanges: {
                    type: 'array',
                    description: 'Lista de mudanças visíveis por área do corpo',
                    items: {
                      type: 'object',
                      properties: {
                        area: {
                          type: 'string',
                          description: 'Área do corpo (ex: Abdômen, Braços, Ombros, Pernas, Costas, Peito)',
                        },
                        change: {
                          type: 'string',
                          enum: ['improved', 'same', 'declined'],
                          description: 'Tipo de mudança observada',
                        },
                        description: {
                          type: 'string',
                          description: 'Descrição detalhada da mudança observada nesta área',
                        },
                      },
                      required: ['area', 'change', 'description'],
                      additionalProperties: false,
                    },
                  },
                  muscleDefinition: {
                    type: 'object',
                    properties: {
                      trend: {
                        type: 'string',
                        enum: ['improving', 'stable', 'declining'],
                        description: 'Tendência geral da definição muscular',
                      },
                      details: {
                        type: 'string',
                        description: 'Detalhes sobre as mudanças na definição muscular',
                      },
                    },
                    required: ['trend', 'details'],
                    additionalProperties: false,
                  },
                  bodyFatDistribution: {
                    type: 'object',
                    properties: {
                      trend: {
                        type: 'string',
                        enum: ['improving', 'stable', 'declining'],
                        description: 'Tendência da distribuição de gordura corporal (improving = redução visível)',
                      },
                      details: {
                        type: 'string',
                        description: 'Detalhes sobre as mudanças na distribuição de gordura',
                      },
                    },
                    required: ['trend', 'details'],
                    additionalProperties: false,
                  },
                  postureAnalysis: {
                    type: 'string',
                    description: 'Observações sobre postura e alinhamento corporal visíveis nas fotos',
                  },
                  confidenceLevel: {
                    type: 'string',
                    enum: ['high', 'medium', 'low'],
                    description: 'Nível de confiança na análise (baseado na qualidade das fotos e visibilidade das mudanças)',
                  },
                  tips: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Dicas para melhorar a qualidade das próximas fotos de progresso (máximo 3)',
                  },
                },
                required: ['overallAssessment', 'visibleChanges', 'muscleDefinition', 'bodyFatDistribution', 'postureAnalysis', 'confidenceLevel', 'tips'],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: 'function', function: { name: 'analyze_body_progress' } },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Limite de requisições excedido. Tente novamente em alguns minutos.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Créditos insuficientes. Entre em contato com o suporte.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ error: 'Erro ao processar análise de imagens' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    console.log('AI Gateway response:', JSON.stringify(data, null, 2));

    // Extract the tool call result
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== 'analyze_body_progress') {
      console.error('Unexpected response format:', data);
      return new Response(
        JSON.stringify({ error: 'Formato de resposta inesperado da IA' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const analysis: AnalysisResult = JSON.parse(toolCall.function.arguments);

    return new Response(
      JSON.stringify({ analysis }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-photos:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Erro interno do servidor' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
