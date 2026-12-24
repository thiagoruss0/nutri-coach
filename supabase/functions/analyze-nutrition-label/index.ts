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

interface NutritionData {
  name: string | null;
  serving_size: number;
  serving_unit: string;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  fiber_grams: number | null;
  sodium_mg: number | null;
  confidence: 'high' | 'medium' | 'low';
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ success: false, error: 'Não autenticado' }),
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
        JSON.stringify({ success: false, error: 'Token inválido' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userId = claimsData.claims.sub;
    console.log(`[Auth] User authenticated: ${userId}`);

    const { data: access, error: accessError } = await supabase.rpc('check_user_access', { _user_id: userId });
    if (accessError || !access?.[0]?.has_access) {
      return new Response(
        JSON.stringify({ success: false, error: 'Acesso não liberado para esta conta' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { imageBase64, mimeType = 'image/jpeg' } = await req.json();

    if (!imageBase64) {
      return new Response(
        JSON.stringify({ success: false, error: 'Imagem não fornecida' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      console.error('LOVABLE_API_KEY not configured');
      return new Response(
        JSON.stringify({ success: false, error: 'Configuração do servidor incompleta' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const systemPrompt = `Você é um especialista em leitura de tabelas nutricionais de produtos alimentícios brasileiros.

TAREFA:
Analise a imagem da tabela nutricional e extraia os dados nutricionais em formato JSON.

REGRAS IMPORTANTES:
1. Valores devem ser por PORÇÃO indicada, não por 100g (a menos que a porção seja 100g)
2. Se a tabela mostrar "por 100g" E "por porção", use os valores POR PORÇÃO
3. Converta unidades se necessário (mg para g, etc.)
4. Se não conseguir ler um valor, use null
5. O nome do produto pode estar fora da tabela, na embalagem visível
6. Porção geralmente está no topo da tabela (ex: "Porção de 30g (2 colheres)")

FORMATO DE SAÍDA (JSON estrito):
{
  "name": "string ou null - nome do produto se visível",
  "serving_size": number - tamanho da porção em gramas ou ml,
  "serving_unit": "g" ou "ml",
  "calories": number - valor energético em kcal,
  "protein_grams": number - proteínas em gramas,
  "carbs_grams": number - carboidratos totais em gramas,
  "fat_grams": number - gorduras totais em gramas,
  "fiber_grams": number ou null - fibra alimentar em gramas,
  "sodium_mg": number ou null - sódio em miligramas,
  "confidence": "high" | "medium" | "low" - confiança na leitura
}

PADRÕES DE TABELAS BRASILEIRAS (ANVISA):
- "Valor energético" ou "Calorias" = calories
- "Carboidratos" ou "Carboidratos totais" = carbs_grams
- "Proteínas" = protein_grams
- "Gorduras totais" = fat_grams
- "Fibra alimentar" = fiber_grams
- "Sódio" = sodium_mg (atenção: geralmente em mg)

VALIDAÇÕES:
- Calorias: deve ser >= 0 e <= 900 por 100g (se parecer maior, verifique a unidade)
- Macros: proteína + carboidratos + gordura deve ser aproximadamente <= serving_size
- Se os valores não fazem sentido, defina confidence como "low"

Responda APENAS com o JSON, sem markdown ou texto adicional.`;

    console.log('Calling Lovable AI for nutrition label analysis...');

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
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${imageBase64}`,
                },
              },
              {
                type: 'text',
                text: 'Analise esta tabela nutricional e extraia os dados em JSON.',
              },
            ],
          },
        ],
        max_tokens: 1000,
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: 'Muitas requisições. Aguarde um momento e tente novamente.' 
          }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (response.status === 402) {
        return new Response(
          JSON.stringify({ 
            success: false, 
            error: 'Créditos de IA esgotados. Entre em contato com o suporte.' 
          }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ success: false, error: 'Erro ao analisar imagem' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      console.error('No content in AI response');
      return new Response(
        JSON.stringify({ success: false, error: 'Resposta vazia da IA' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Raw AI response:', content);

    // Parse JSON from response (handle markdown code blocks)
    let jsonStr = content.trim();
    const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim();
    } else {
      // Try to find raw JSON object
      const rawMatch = jsonStr.match(/\{[\s\S]*\}/);
      if (rawMatch) {
        jsonStr = rawMatch[0];
      }
    }

    let nutritionData: NutritionData;
    try {
      nutritionData = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('Failed to parse JSON:', parseError, 'Content:', jsonStr);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Não foi possível interpretar a tabela. Tente uma foto mais nítida.' 
        }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate and clean data
    const validated = validateNutritionData(nutritionData);
    
    if (!validated.success) {
      return new Response(
        JSON.stringify({ success: false, error: validated.error }),
        { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Validated nutrition data:', validated.data);

    return new Response(
      JSON.stringify({ success: true, data: validated.data }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('analyze-nutrition-label error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Erro desconhecido' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function validateNutritionData(data: any): { success: true; data: NutritionData } | { success: false; error: string } {
  // Required fields
  if (typeof data.calories !== 'number' || data.calories < 0) {
    return { success: false, error: 'Calorias não identificadas na imagem' };
  }

  if (typeof data.serving_size !== 'number' || data.serving_size <= 0) {
    data.serving_size = 100; // Default to 100g
  }

  // Ensure non-negative values
  const numericFields = ['protein_grams', 'carbs_grams', 'fat_grams'];
  for (const field of numericFields) {
    if (typeof data[field] !== 'number' || data[field] < 0) {
      data[field] = 0;
    }
  }

  // Optional fields - allow null
  if (data.fiber_grams !== null && (typeof data.fiber_grams !== 'number' || data.fiber_grams < 0)) {
    data.fiber_grams = null;
  }

  if (data.sodium_mg !== null && (typeof data.sodium_mg !== 'number' || data.sodium_mg < 0)) {
    data.sodium_mg = null;
  }

  // Sanity check: calories per 100g shouldn't exceed ~900 (pure fat)
  const caloriesPer100g = (data.calories / data.serving_size) * 100;
  if (caloriesPer100g > 950) {
    return { success: false, error: 'Valores nutricionais parecem incorretos. Verifique a imagem.' };
  }

  // Validate serving unit
  if (!['g', 'ml'].includes(data.serving_unit)) {
    data.serving_unit = 'g';
  }

  // Validate confidence
  if (!['high', 'medium', 'low'].includes(data.confidence)) {
    data.confidence = 'medium';
  }

  return {
    success: true,
    data: {
      name: typeof data.name === 'string' ? data.name : null,
      serving_size: Math.round(data.serving_size),
      serving_unit: data.serving_unit,
      calories: Math.round(data.calories),
      protein_grams: Math.round(data.protein_grams * 10) / 10,
      carbs_grams: Math.round(data.carbs_grams * 10) / 10,
      fat_grams: Math.round(data.fat_grams * 10) / 10,
      fiber_grams: data.fiber_grams !== null ? Math.round(data.fiber_grams * 10) / 10 : null,
      sodium_mg: data.sodium_mg !== null ? Math.round(data.sodium_mg) : null,
      confidence: data.confidence,
    },
  };
}
