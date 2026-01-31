import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Validate authorization
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Validate JWT and get user
    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    
    if (claimsError || !claimsData?.claims) {
      console.error('Claims error:', claimsError);
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userId = claimsData.claims.sub;

    // Check if user is admin
    const { data: isAdmin, error: roleError } = await supabase.rpc('has_role', {
      _user_id: userId,
      _role: 'admin'
    });

    if (roleError || !isAdmin) {
      console.error('Role check error:', roleError);
      return new Response(
        JSON.stringify({ error: 'Forbidden: Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Admin users list requested by:', userId);

    // Get all users from auth.users using admin API
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
      throw new Error(`Failed to list users: ${authError.message}`);
    }

    // Get profiles with suspension and subscription status
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, suspended_at, suspended_reason, has_lifetime_access, subscription_status, subscription_tier');

    // Get user roles
    const { data: userRoles } = await supabase
      .from('user_roles')
      .select('user_id, role');

    // Get meals count per user
    const { data: mealsCounts } = await supabase
      .from('consumed_meals')
      .select('user_id');

    const mealsCountMap = mealsCounts?.reduce((acc, meal) => {
      acc[meal.user_id] = (acc[meal.user_id] || 0) + 1;
      return acc;
    }, {} as Record<string, number>) || {};

    // Build user list
    const users = authUsers.users.map(authUser => {
      const profile = profiles?.find(p => p.id === authUser.id);
      const userRole = userRoles?.find(r => r.user_id === authUser.id);

      return {
        id: authUser.id,
        email: authUser.email || '',
        full_name: profile?.full_name || null,
        role: userRole?.role || 'user',
        created_at: authUser.created_at,
        last_sign_in_at: authUser.last_sign_in_at,
        meals_count: mealsCountMap[authUser.id] || 0,
        suspended_at: profile?.suspended_at || null,
        suspended_reason: profile?.suspended_reason || null,
        has_lifetime_access: profile?.has_lifetime_access || false,
        subscription_status: profile?.subscription_status || null,
        subscription_tier: profile?.subscription_tier || null,
      };
    });

    // Sort by created_at descending
    users.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    console.log(`Returning ${users.length} users`);

    return new Response(
      JSON.stringify({ users }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in admin-get-users:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
