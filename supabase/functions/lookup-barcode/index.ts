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

interface OpenFoodFactsProduct {
  code: string;
  product_name?: string;
  brands?: string;
  serving_size?: string;
  serving_quantity?: number;
  nutriments?: {
    'energy-kcal_100g'?: number;
    'proteins_100g'?: number;
    'carbohydrates_100g'?: number;
    'fat_100g'?: number;
    'fiber_100g'?: number;
    'sodium_100g'?: number;
  };
  image_url?: string;
  image_small_url?: string;
}

interface BarcodeProduct {
  barcode: string;
  name: string;
  brand?: string;
  serving_size: number;
  serving_unit: string;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  fiber_grams?: number;
  sodium_mg?: number;
  image_url?: string;
  source: 'local' | 'openfoodfacts';
}

const OFF_API_URL = 'https://world.openfoodfacts.org/api/v2/product';

async function lookupOpenFoodFacts(barcode: string): Promise<BarcodeProduct | null> {
  console.log(`[OFF] Looking up barcode: ${barcode}`);
  
  try {
    const response = await fetch(`${OFF_API_URL}/${barcode}.json`, {
      headers: {
        'User-Agent': 'NutriSuit/1.0 (https://nutrisuit.lovable.app)',
      },
    });

    if (!response.ok) {
      console.log(`[OFF] API returned status: ${response.status}`);
      return null;
    }

    const data = await response.json();
    
    if (data.status !== 1 || !data.product) {
      console.log(`[OFF] Product not found for barcode: ${barcode}`);
      return null;
    }

    const product: OpenFoodFactsProduct = data.product;
    const nutriments = product.nutriments || {};

    // Extract serving size from string like "200ml" or "30g"
    let servingSize = 100;
    let servingUnit = 'g';
    
    if (product.serving_quantity) {
      servingSize = product.serving_quantity;
    } else if (product.serving_size) {
      const match = product.serving_size.match(/(\d+(?:\.\d+)?)\s*(g|ml|kg|l)/i);
      if (match) {
        servingSize = parseFloat(match[1]);
        servingUnit = match[2].toLowerCase();
        // Convert kg/l to g/ml
        if (servingUnit === 'kg' || servingUnit === 'l') {
          servingSize *= 1000;
          servingUnit = servingUnit === 'kg' ? 'g' : 'ml';
        }
      }
    }

    const result: BarcodeProduct = {
      barcode: barcode,
      name: product.product_name || `Produto ${barcode}`,
      brand: product.brands,
      serving_size: servingSize,
      serving_unit: servingUnit,
      // All values from OFF are per 100g
      calories: Math.round(nutriments['energy-kcal_100g'] || 0),
      protein_grams: Math.round((nutriments['proteins_100g'] || 0) * 10) / 10,
      carbs_grams: Math.round((nutriments['carbohydrates_100g'] || 0) * 10) / 10,
      fat_grams: Math.round((nutriments['fat_100g'] || 0) * 10) / 10,
      fiber_grams: nutriments['fiber_100g'] ? Math.round(nutriments['fiber_100g'] * 10) / 10 : undefined,
      // sodium in OFF is in g per 100g, we need mg
      sodium_mg: nutriments['sodium_100g'] ? Math.round(nutriments['sodium_100g'] * 1000) : undefined,
      image_url: product.image_small_url || product.image_url,
      source: 'openfoodfacts',
    };

    console.log(`[OFF] Found product: ${result.name}`);
    return result;
  } catch (error) {
    console.error('[OFF] Error fetching product:', error);
    return null;
  }
}

Deno.serve(async (req) => {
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

    const { barcode } = await req.json();

    if (!barcode || typeof barcode !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Barcode is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate barcode format (EAN-13, EAN-8, UPC-A, UPC-E)
    const cleanBarcode = barcode.replace(/\D/g, '');
    if (![8, 12, 13, 14].includes(cleanBarcode.length)) {
      return new Response(
        JSON.stringify({ error: 'Invalid barcode format. Expected EAN-8, EAN-13, UPC-A, or UPC-E.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[Barcode] Processing barcode: ${cleanBarcode}`);

    // Use the authenticated Supabase client (already created above)

    // First, check local database
    const { data: localFood, error: dbError } = await supabase
      .from('foods')
      .select('*')
      .eq('barcode', cleanBarcode)
      .maybeSingle();

    if (dbError) {
      console.error('[DB] Error querying local foods:', dbError);
    }

    if (localFood) {
      console.log(`[DB] Found local food: ${localFood.name}`);
      const result: BarcodeProduct = {
        barcode: cleanBarcode,
        name: localFood.name,
        serving_size: localFood.serving_size,
        serving_unit: localFood.serving_unit || 'g',
        calories: localFood.calories,
        protein_grams: localFood.protein_grams,
        carbs_grams: localFood.carbs_grams,
        fat_grams: localFood.fat_grams,
        fiber_grams: localFood.fiber_grams,
        sodium_mg: localFood.sodium_mg,
        source: 'local',
      };

      return new Response(
        JSON.stringify({ success: true, product: result }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Not found locally, try Open Food Facts
    const offProduct = await lookupOpenFoodFacts(cleanBarcode);

    if (offProduct) {
      return new Response(
        JSON.stringify({ success: true, product: offProduct }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Not found anywhere
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: 'Product not found',
        barcode: cleanBarcode 
      }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[Barcode] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
