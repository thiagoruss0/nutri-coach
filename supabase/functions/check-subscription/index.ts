import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const logStep = (step: string, details?: Record<string, unknown>) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Buscar perfil do usuário
    const { data: profile, error: profileError } = await supabaseClient
      .from("profiles")
      .select("subscription_status, subscription_tier, subscription_end, trial_ends_at, has_lifetime_access, suspended_at, stripe_customer_id")
      .eq("id", user.id)
      .single();

    if (profileError) {
      logStep("Profile not found", { error: profileError.message });
      throw new Error("Profile not found");
    }

    // Se está suspenso
    if (profile.suspended_at) {
      logStep("User is suspended");
      return new Response(JSON.stringify({
        has_access: false,
        access_type: "suspended",
        days_remaining: 0,
        subscription_tier: null,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Se tem acesso vitalício
    if (profile.has_lifetime_access) {
      logStep("User has lifetime access");
      return new Response(JSON.stringify({
        has_access: true,
        access_type: "lifetime",
        days_remaining: 999,
        subscription_tier: null,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Verificar assinatura no Stripe
    let stripeError: unknown = null;
    try {
      const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
      const customers = await stripe.customers.list({ email: user.email, limit: 1 });
      
      if (customers.data.length > 0) {
        const customerId = customers.data[0].id;
        logStep("Found Stripe customer", { customerId });

        // Atualizar stripe_customer_id se necessário
        if (profile.stripe_customer_id !== customerId) {
          await supabaseClient
            .from("profiles")
            .update({ stripe_customer_id: customerId })
            .eq("id", user.id);
        }

        const subscriptions = await stripe.subscriptions.list({
          customer: customerId,
          status: "active",
          limit: 1,
        });

        if (subscriptions.data.length > 0) {
          const subscription = subscriptions.data[0];
          const subscriptionEnd = new Date(subscription.items.data[0].current_period_end * 1000);
          const daysRemaining = Math.ceil((subscriptionEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          
          // Determinar tier pelo intervalo
          const priceInterval = subscription.items.data[0].price.recurring?.interval;
          const tier = priceInterval === "year" ? "annual" : "monthly";

          logStep("Active subscription found", { 
            subscriptionId: subscription.id, 
            tier,
            endDate: subscriptionEnd.toISOString() 
          });

          // Atualizar perfil com dados da assinatura
          await supabaseClient
            .from("profiles")
            .update({
              subscription_status: "active",
              subscription_tier: tier,
              subscription_end: subscriptionEnd.toISOString(),
            })
            .eq("id", user.id);

          return new Response(JSON.stringify({
            has_access: true,
            access_type: "subscription",
            days_remaining: daysRemaining,
            subscription_tier: tier,
            subscription_end: subscriptionEnd.toISOString(),
          }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 200,
          });
        } else {
          logStep("No active subscription found");
          
          // Atualizar status se tinha assinatura mas não tem mais
          if (profile.subscription_status === "active") {
            await supabaseClient
              .from("profiles")
              .update({ subscription_status: "canceled" })
              .eq("id", user.id);
          }
        }
      }
    } catch (error) {
      stripeError = error;
      logStep("Stripe check failed", { error: error instanceof Error ? error.message : String(error) });
    }

    // Stripe indisponível: usar a última assinatura gravada no perfil
    const savedEnd = profile.subscription_end ? new Date(profile.subscription_end) : null;
    if (stripeError && profile.subscription_status === "active" && savedEnd && savedEnd > new Date()) {
      return new Response(JSON.stringify({
        has_access: true,
        access_type: "subscription",
        days_remaining: Math.ceil((savedEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
        subscription_tier: profile.subscription_tier,
        subscription_end: savedEnd.toISOString(),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Verificar trial
    const trialEndsAt = profile.trial_ends_at ? new Date(profile.trial_ends_at) : null;
    
    if (trialEndsAt && trialEndsAt > new Date()) {
      const daysRemaining = Math.ceil((trialEndsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      logStep("User in trial period", { daysRemaining, trialEndsAt: trialEndsAt.toISOString() });
      
      return new Response(JSON.stringify({
        has_access: true,
        access_type: "trial",
        days_remaining: daysRemaining,
        subscription_tier: null,
        trial_ends_at: trialEndsAt.toISOString(),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Sem resposta do Stripe não dá para afirmar que o acesso expirou
    if (stripeError) throw stripeError;

    // Trial expirado
    logStep("Trial expired or no subscription");
    return new Response(JSON.stringify({
      has_access: false,
      access_type: "expired",
      days_remaining: 0,
      subscription_tier: null,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
