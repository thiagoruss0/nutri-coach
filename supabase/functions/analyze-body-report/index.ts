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

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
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

    const { imageBase64, mimeType } = await req.json();

    if (!imageBase64) {
      return new Response(
        JSON.stringify({ success: false, error: "Image data is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY not configured");
      return new Response(
        JSON.stringify({ success: false, error: "AI service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Analyzing body composition report...");

    const systemPrompt = `Você é um especialista em OCR e análise de relatórios de composição corporal de balanças de bioimpedância.

## BALANÇAS SUPORTADAS E SEUS CAMPOS ESPECÍFICOS:

### InBody (370, 570, 770, etc.)
- Logo "InBody" no topo
- "Body Composition Analysis" como título
- Peso: "Weight" em kg
- Massa Muscular Esquelética: "Skeletal Muscle Mass" ou "SMM" em kg
- Massa de Gordura Corporal: "Body Fat Mass" em kg
- Percentual de Gordura: "Percent Body Fat" ou "PBF" em %
- Água Corporal Total: "Total Body Water" ou "TBW" em litros
- Proteína: "Protein" em kg
- Minerais: "Minerals" em kg
- IMC: "BMI" em kg/m²
- Taxa Metabólica Basal: "Basal Metabolic Rate" ou "BMR" em kcal
- Nível de Gordura Visceral: "Visceral Fat Level" (número inteiro 1-20+)
- Pontuação InBody: "InBody Score" (0-100)
- Massa Magra: "Lean Body Mass" ou "Fat Free Mass" em kg

### Fitdays / Renpho / Xiaomi
- Apps de balança inteligente
- Interface colorida com gráficos
- Peso: geralmente no topo em destaque
- Gordura Corporal: "Body Fat" ou "Gordura Corporal" em %
- Massa Muscular: "Muscle Mass" ou "Massa Muscular" em kg ou %
- Água Corporal: "Body Water" em % (converter para litros: peso × %)
- Proteína: "Protein" em % ou kg
- Massa Óssea: "Bone Mass" em kg (equivale a minerais)
- IMC: "BMI" 
- Taxa Metabólica: "BMR" ou "Metabolic Age"
- Gordura Visceral: número inteiro

## REGRAS DE EXTRAÇÃO (CRÍTICO):

1. VALORES NUMÉRICOS:
   - Peso: geralmente 40-150 kg para adultos
   - Gordura Corporal: 3-50% (se > 100, provavelmente erro de OCR, divida por 10)
   - Massa Muscular Esquelética: 15-50 kg
   - Massa Magra Total: 30-80 kg
   - Água Corporal: 20-60 litros (se em %, multiplique pelo peso)
   - Proteína: 5-20 kg
   - Minerais: 2-5 kg
   - IMC: 15-40 kg/m²
   - TMB: 1000-2500 kcal
   - Gordura Visceral: 1-30 (inteiro)
   - Pontuação: 50-100

2. DIFERENÇA IMPORTANTE:
   - "skeletal_muscle_mass" = Massa Muscular ESQUELÉTICA (só músculos)
   - "muscle_mass" = Massa MAGRA TOTAL (músculos + órgãos + ossos - gordura)
   - Se só houver um valor de massa muscular, coloque em "skeletal_muscle_mass"

3. DATAS:
   - Procure por data no formato DD/MM/YYYY, MM/DD/YYYY ou YYYY-MM-DD
   - Converta para formato ISO: YYYY-MM-DD

4. CUIDADO COM OCR:
   - "1" pode ser confundido com "l" ou "|"
   - "0" pode ser confundido com "O"
   - Vírgula decimal brasileira (18,5) vs ponto (18.5)
   - Verifique se os valores fazem sentido fisiologicamente

## FORMATO DE SAÍDA (JSON ESTRITO):

\`\`\`json
{
  "report_source": "InBody" | "Fitdays" | "Renpho" | "Xiaomi" | "Outro",
  "date": "YYYY-MM-DD" | null,
  "weight": <número em kg> | null,
  "body_fat_percentage": <número 3-60> | null,
  "skeletal_muscle_mass": <número em kg> | null,
  "muscle_mass": <número em kg, massa magra total> | null,
  "body_water": <número em LITROS> | null,
  "protein_mass": <número em kg> | null,
  "mineral_mass": <número em kg> | null,
  "bmi": <número> | null,
  "bmr": <número em kcal> | null,
  "visceral_fat_level": <inteiro 1-30> | null,
  "inbody_score": <inteiro 0-100> | null
}
\`\`\`

RETORNE APENAS O JSON, SEM EXPLICAÇÕES ADICIONAIS.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType || "image/jpeg"};base64,${imageBase64}`,
                },
              },
              {
                type: "text",
                text: "Analise este relatório de composição corporal e extraia os dados em formato JSON.",
              },
            ],
          },
        ],
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ success: false, error: "Limite de requisições excedido. Tente novamente em alguns minutos." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ success: false, error: "Créditos de IA esgotados. Adicione créditos ao workspace." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ success: false, error: "Erro ao analisar o relatório" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;

    if (!content) {
      return new Response(
        JSON.stringify({ success: false, error: "Resposta vazia da IA" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("AI response:", content);

    // Parse the JSON from the response
    let extractedData;
    try {
      // Clean the content - remove markdown code blocks if present
      let jsonStr = content;
      
      // Try to extract JSON from markdown code blocks first
      const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch && codeBlockMatch[1]) {
        jsonStr = codeBlockMatch[1].trim();
      } else {
        // Try to extract raw JSON object
        const jsonObjectMatch = content.match(/\{[\s\S]*\}/);
        if (jsonObjectMatch) {
          jsonStr = jsonObjectMatch[0];
        }
      }
      
      extractedData = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error("Failed to parse AI response as JSON:", parseError);
      console.error("Raw content:", content);
      
      // Last resort: try to find and parse any JSON-like structure
      try {
        const jsonMatch = content.match(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/);
        if (jsonMatch) {
          extractedData = JSON.parse(jsonMatch[0]);
        } else {
          return new Response(
            JSON.stringify({ success: false, error: "Não foi possível extrair dados do relatório. Tente novamente." }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      } catch {
        return new Response(
          JSON.stringify({ success: false, error: "Formato de resposta inválido. Tente enviar uma imagem mais clara." }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    console.log("Extracted data before validation:", extractedData);

    // Basic backend validation and auto-correction
    const validateAndClean = (data: any) => {
      const cleaned = { ...data };

      // Correct obviously wrong body_fat_percentage (e.g., 183 -> 18.3)
      if (cleaned.body_fat_percentage !== null && cleaned.body_fat_percentage > 100) {
        console.log(`Correcting body_fat_percentage from ${cleaned.body_fat_percentage} to ${cleaned.body_fat_percentage / 10}`);
        cleaned.body_fat_percentage = cleaned.body_fat_percentage / 10;
      }

      // Remove clearly impossible values
      if (cleaned.weight !== null && (cleaned.weight < 20 || cleaned.weight > 300)) {
        console.log(`Removing invalid weight: ${cleaned.weight}`);
        cleaned.weight = null;
      }

      if (cleaned.bmi !== null && (cleaned.bmi < 10 || cleaned.bmi > 60)) {
        console.log(`Removing invalid BMI: ${cleaned.bmi}`);
        cleaned.bmi = null;
      }

      if (cleaned.inbody_score !== null && cleaned.inbody_score > 100) {
        console.log(`Capping inbody_score from ${cleaned.inbody_score} to 100`);
        cleaned.inbody_score = 100;
      }

      if (cleaned.visceral_fat_level !== null && cleaned.visceral_fat_level > 50) {
        console.log(`Removing invalid visceral_fat_level: ${cleaned.visceral_fat_level}`);
        cleaned.visceral_fat_level = null;
      }

      return cleaned;
    };

    const cleanedData = validateAndClean(extractedData);
    console.log("Cleaned data:", cleanedData);

    return new Response(
      JSON.stringify({ success: true, data: cleanedData }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error analyzing report:", error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
