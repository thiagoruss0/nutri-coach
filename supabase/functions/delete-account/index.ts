import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with the user's token
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Client with user's token to verify identity
    const supabaseUser = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    });

    // Get the current user
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    
    if (userError || !user) {
      console.error('Error getting user:', userError);
      return new Response(
        JSON.stringify({ error: 'Invalid or expired token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userId = user.id;
    console.log(`Deleting account for user: ${userId}`);

    // Create admin client to delete data
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Delete user data from all tables (order matters due to foreign keys)
    const tablesToDelete = [
      'meal_food_items', // Has FK to consumed_meals
      'progress_photos', // Has FK to body_evolution
      'consumed_meals',
      'body_evolution',
      'weekly_checkins',
      'monthly_reports',
      'performance_logs',
      'user_configurations',
      'profiles',
    ];

    for (const table of tablesToDelete) {
      let query;
      
      if (table === 'meal_food_items') {
        // Delete meal items for meals belonging to this user
        const { data: meals } = await supabaseAdmin
          .from('consumed_meals')
          .select('id')
          .eq('user_id', userId);
        
        if (meals && meals.length > 0) {
          const mealIds = meals.map(m => m.id);
          const { error } = await supabaseAdmin
            .from('meal_food_items')
            .delete()
            .in('consumed_meal_id', mealIds);
          
          if (error) {
            console.error(`Error deleting ${table}:`, error);
          } else {
            console.log(`Deleted items from ${table}`);
          }
        }
        continue;
      }

      if (table === 'profiles') {
        query = supabaseAdmin.from(table).delete().eq('id', userId);
      } else {
        query = supabaseAdmin.from(table).delete().eq('user_id', userId);
      }

      const { error } = await query;
      if (error) {
        console.error(`Error deleting from ${table}:`, error);
      } else {
        console.log(`Deleted from ${table}`);
      }
    }

    // Delete user's custom foods
    const { error: foodsError } = await supabaseAdmin
      .from('foods')
      .delete()
      .eq('user_id', userId);
    
    if (foodsError) {
      console.error('Error deleting custom foods:', foodsError);
    }

    // Delete storage files
    const buckets = ['progress-photos', 'body-reports'];
    for (const bucket of buckets) {
      try {
        const { data: files } = await supabaseAdmin.storage
          .from(bucket)
          .list(userId);
        
        if (files && files.length > 0) {
          const filePaths = files.map(f => `${userId}/${f.name}`);
          await supabaseAdmin.storage.from(bucket).remove(filePaths);
          console.log(`Deleted ${files.length} files from ${bucket}`);
        }
      } catch (err) {
        console.error(`Error deleting from bucket ${bucket}:`, err);
      }
    }

    // Finally, delete the auth user
    const { error: deleteUserError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    
    if (deleteUserError) {
      console.error('Error deleting auth user:', deleteUserError);
      return new Response(
        JSON.stringify({ error: 'Failed to delete user account' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Successfully deleted account for user: ${userId}`);

    return new Response(
      JSON.stringify({ success: true, message: 'Account deleted successfully' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
