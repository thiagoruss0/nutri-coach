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

    const adminUserId = claimsData.claims.sub;

    // Check if user is admin
    const { data: isAdmin, error: roleError } = await supabase.rpc('has_role', {
      _user_id: adminUserId,
      _role: 'admin'
    });

    if (roleError || !isAdmin) {
      console.error('Role check error:', roleError);
      return new Response(
        JSON.stringify({ error: 'Forbidden: Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const { userId, action, role } = await req.json();

    if (!userId || !action) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: userId and action' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Prevent self-modification
    if (userId === adminUserId) {
      return new Response(
        JSON.stringify({ error: 'Cannot modify your own account' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Admin ${adminUserId} performing ${action} on user ${userId}`);

    switch (action) {
      case 'update_role': {
        if (!role || !['admin', 'user'].includes(role)) {
          return new Response(
            JSON.stringify({ error: 'Invalid role. Must be "admin" or "user"' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Each user has a single role: drop the others before writing the new one
        const { error: deleteError } = await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', userId)
          .neq('role', role);

        if (deleteError) {
          throw new Error(`Failed to remove previous role: ${deleteError.message}`);
        }

        const { error: upsertError } = await supabase
          .from('user_roles')
          .upsert(
            { user_id: userId, role },
            { onConflict: 'user_id,role' }
          );

        if (upsertError) {
          throw new Error(`Failed to update role: ${upsertError.message}`);
        }

        console.log(`Role updated to ${role} for user ${userId}`);

        return new Response(
          JSON.stringify({ success: true, message: `Role updated to ${role}` }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'suspend': {
        const reason = (await req.clone().json()).reason || 'Conta suspensa pelo administrador';
        console.log(`Suspending user ${userId} with reason: ${reason}`);

        const { error: suspendError } = await supabase
          .from('profiles')
          .update({
            suspended_at: new Date().toISOString(),
            suspended_reason: reason
          })
          .eq('id', userId);

        if (suspendError) {
          throw new Error(`Failed to suspend user: ${suspendError.message}`);
        }

        console.log(`User ${userId} suspended successfully`);

        return new Response(
          JSON.stringify({ success: true, message: 'User suspended successfully' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'unsuspend': {
        console.log(`Unsuspending user ${userId}`);

        const { error: unsuspendError } = await supabase
          .from('profiles')
          .update({
            suspended_at: null,
            suspended_reason: null
          })
          .eq('id', userId);

        if (unsuspendError) {
          throw new Error(`Failed to unsuspend user: ${unsuspendError.message}`);
        }

        console.log(`User ${userId} unsuspended successfully`);

        return new Response(
          JSON.stringify({ success: true, message: 'User unsuspended successfully' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'grant_lifetime_access': {
        console.log(`Granting lifetime access to user ${userId}`);

        const { error: grantError } = await supabase
          .from('profiles')
          .update({ has_lifetime_access: true })
          .eq('id', userId);

        if (grantError) {
          throw new Error(`Failed to grant lifetime access: ${grantError.message}`);
        }

        console.log(`Lifetime access granted to user ${userId}`);

        return new Response(
          JSON.stringify({ success: true, message: 'Lifetime access granted successfully' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'revoke_lifetime_access': {
        console.log(`Revoking lifetime access from user ${userId}`);

        const { error: revokeError } = await supabase
          .from('profiles')
          .update({ has_lifetime_access: false })
          .eq('id', userId);

        if (revokeError) {
          throw new Error(`Failed to revoke lifetime access: ${revokeError.message}`);
        }

        console.log(`Lifetime access revoked from user ${userId}`);

        return new Response(
          JSON.stringify({ success: true, message: 'Lifetime access revoked successfully' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'delete': {
        console.log(`Deleting user ${userId} and all associated data`);

        // Delete user data in order (respecting foreign keys)
        
        // 1. Delete meal food items (via consumed_meals cascade)
        // 2. Delete consumed meals
        await supabase.from('consumed_meals').delete().eq('user_id', userId);

        // 3. Delete food favorites
        await supabase.from('food_favorites').delete().eq('user_id', userId);

        // 4. Delete custom foods
        await supabase.from('foods').delete().eq('user_id', userId);

        // 5. Delete progress photos
        await supabase.from('progress_photos').delete().eq('user_id', userId);

        // 6. Delete body evolution
        await supabase.from('body_evolution').delete().eq('user_id', userId);

        // 7. Delete weekly checkins
        await supabase.from('weekly_checkins').delete().eq('user_id', userId);

        // 8. Delete monthly reports
        await supabase.from('monthly_reports').delete().eq('user_id', userId);

        // 9. Delete performance logs
        await supabase.from('performance_logs').delete().eq('user_id', userId);

        // 10. Delete user configurations
        await supabase.from('user_configurations').delete().eq('user_id', userId);

        // 11. Delete user roles
        await supabase.from('user_roles').delete().eq('user_id', userId);

        // 12. Delete profile
        await supabase.from('profiles').delete().eq('id', userId);

        // 13. Delete auth user
        const { error: deleteAuthError } = await supabase.auth.admin.deleteUser(userId);

        if (deleteAuthError) {
          throw new Error(`Failed to delete auth user: ${deleteAuthError.message}`);
        }

        console.log(`User ${userId} deleted successfully`);

        return new Response(
          JSON.stringify({ success: true, message: 'User deleted successfully' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

  } catch (error) {
    console.error('Error in admin-update-user:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
