import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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

    const systemPrompt = `Você é um especialista em análise de relatórios de composição corporal de balanças de bioimpedância como InBody e Fitdays.

Analise a imagem do relatório e extraia os seguintes dados em formato JSON:

{
  "report_source": "InBody" ou "Fitdays" ou "Outro",
  "date": "YYYY-MM-DD" (data do exame, se visível),
  "weight": número em kg,
  "body_fat_percentage": número em %,
  "skeletal_muscle_mass": número em kg (massa muscular esquelética),
  "muscle_mass": número em kg (massa magra total, se diferente da esquelética),
  "body_water": número em litros,
  "protein_mass": número em kg,
  "mineral_mass": número em kg,
  "bmi": número (IMC),
  "bmr": número em kcal (taxa metabólica basal),
  "visceral_fat_level": número inteiro (nível de gordura visceral),
  "inbody_score": número inteiro de 0-100 (pontuação InBody/Fitdays)
}

IMPORTANTE:
- Retorne APENAS o JSON, sem texto adicional
- Use null para campos não encontrados
- Números devem ser valores numéricos, não strings
- Identifique corretamente a fonte (InBody tem logo específico, Fitdays também)
- A data deve estar no formato ISO (YYYY-MM-DD)`;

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
