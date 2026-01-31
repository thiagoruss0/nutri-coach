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

    console.log('Admin invites list requested by:', userId);

    // Get all invitations with admin info
    const { data: invitations, error: invitesError } = await supabase
      .from('invitations')
      .select('*')
      .order('created_at', { ascending: false });

    if (invitesError) {
      throw new Error(`Failed to list invitations: ${invitesError.message}`);
    }

    // Get admin names
    const adminIds = [...new Set(invitations?.map(i => i.invited_by).filter(Boolean))];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', adminIds);

    // Build invite list with admin names and computed status
    const invites = invitations?.map(invite => {
      const adminProfile = profiles?.find(p => p.id === invite.invited_by);
      const isExpired = new Date(invite.expires_at) < new Date();
      const computedStatus = invite.status === 'pending' && isExpired ? 'expired' : invite.status;

      return {
        ...invite,
        invited_by_name: adminProfile?.full_name || 'Admin',
        computed_status: computedStatus,
      };
    }) || [];

    console.log(`Returning ${invites.length} invitations`);

    return new Response(
      JSON.stringify({ invitations: invites }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in admin-get-invites:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
