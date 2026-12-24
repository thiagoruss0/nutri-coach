export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      body_evolution: {
        Row: {
          bmi: number | null
          bmr: number | null
          body_fat_percentage: number | null
          body_water: number | null
          created_at: string
          date: string
          id: string
          inbody_score: number | null
          mineral_mass: number | null
          muscle_mass: number | null
          notes: string | null
          protein_mass: number | null
          report_file_path: string | null
          report_source: string | null
          skeletal_muscle_mass: number | null
          user_id: string
          visceral_fat_level: number | null
          weight: number
        }
        ComputedFields: never
        Insert: {
          bmi?: number | null
          bmr?: number | null
          body_fat_percentage?: number | null
          body_water?: number | null
          created_at?: string
          date?: string
          id?: string
          inbody_score?: number | null
          mineral_mass?: number | null
          muscle_mass?: number | null
          notes?: string | null
          protein_mass?: number | null
          report_file_path?: string | null
          report_source?: string | null
          skeletal_muscle_mass?: number | null
          user_id: string
          visceral_fat_level?: number | null
          weight: number
        }
        Update: {
          bmi?: number | null
          bmr?: number | null
          body_fat_percentage?: number | null
          body_water?: number | null
          created_at?: string
          date?: string
          id?: string
          inbody_score?: number | null
          mineral_mass?: number | null
          muscle_mass?: number | null
          notes?: string | null
          protein_mass?: number | null
          report_file_path?: string | null
          report_source?: string | null
          skeletal_muscle_mass?: number | null
          user_id?: string
          visceral_fat_level?: number | null
          weight?: number
        }
        Relationships: []
      }
      consumed_meals: {
        Row: {
          carbs_grams: number
          created_at: string
          date: string
          fat_grams: number
          id: string
          meal_type: string
          notes: string | null
          protein_grams: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          carbs_grams?: number
          created_at?: string
          date?: string
          fat_grams?: number
          id?: string
          meal_type: string
          notes?: string | null
          protein_grams?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          carbs_grams?: number
          created_at?: string
          date?: string
          fat_grams?: number
          id?: string
          meal_type?: string
          notes?: string | null
          protein_grams?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      food_favorites: {
        Row: {
          created_at: string | null
          food_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          food_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          food_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_favorites_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      foods: {
        Row: {
          barcode: string | null
          calories: number
          carbs_grams: number
          category: string | null
          created_at: string | null
          fat_grams: number
          fiber_grams: number | null
          id: string
          name: string
          protein_grams: number
          serving_description: string | null
          serving_size: number
          serving_unit: string | null
          sodium_mg: number | null
          source: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          calories?: number
          carbs_grams?: number
          category?: string | null
          created_at?: string | null
          fat_grams?: number
          fiber_grams?: number | null
          id?: string
          name: string
          protein_grams?: number
          serving_description?: string | null
          serving_size?: number
          serving_unit?: string | null
          sodium_mg?: number | null
          source?: string | null
          user_id?: string | null
        }
        Update: {
          barcode?: string | null
          calories?: number
          carbs_grams?: number
          category?: string | null
          created_at?: string | null
          fat_grams?: number
          fiber_grams?: number | null
          id?: string
          name?: string
          protein_grams?: number
          serving_description?: string | null
          serving_size?: number
          serving_unit?: string | null
          sodium_mg?: number | null
          source?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string | null
          email: string
          expires_at: string | null
          id: string
          invited_by: string | null
          invited_name: string | null
          personal_message: string | null
          status: string
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string | null
          email: string
          expires_at?: string | null
          id?: string
          invited_by?: string | null
          invited_name?: string | null
          personal_message?: string | null
          status?: string
          token: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string | null
          email?: string
          expires_at?: string | null
          id?: string
          invited_by?: string | null
          invited_name?: string | null
          personal_message?: string | null
          status?: string
          token?: string
        }
        Relationships: []
      }
      meal_food_items: {
        Row: {
          calories: number
          carbs_grams: number
          consumed_meal_id: string
          created_at: string | null
          fat_grams: number
          food_id: string | null
          food_name: string
          id: string
          protein_grams: number
          quantity: number
          serving_size: number
        }
        ComputedFields: never
        Insert: {
          calories: number
          carbs_grams: number
          consumed_meal_id: string
          created_at?: string | null
          fat_grams: number
          food_id?: string | null
          food_name: string
          id?: string
          protein_grams: number
          quantity?: number
          serving_size: number
        }
        Update: {
          calories?: number
          carbs_grams?: number
          consumed_meal_id?: string
          created_at?: string | null
          fat_grams?: number
          food_id?: string | null
          food_name?: string
          id?: string
          protein_grams?: number
          quantity?: number
          serving_size?: number
        }
        Relationships: [
          {
            foreignKeyName: "meal_food_items_consumed_meal_id_fkey"
            columns: ["consumed_meal_id"]
            isOneToOne: false
            referencedRelation: "consumed_meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_food_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_reports: {
        Row: {
          ai_highlights: Json | null
          ai_recommendations: Json | null
          ai_summary: string | null
          avg_daily_calories: number | null
          avg_daily_carbs: number | null
          avg_daily_fat: number | null
          avg_daily_protein: number | null
          avg_weight: number | null
          body_fat_change: number | null
          checkins_ahead: number | null
          checkins_behind: number | null
          checkins_on_track: number | null
          created_at: string
          daily_nutrition_data: Json | null
          daily_weight_data: Json | null
          days_logged: number | null
          deficit_adjustments: Json | null
          end_body_fat: number | null
          end_weight: number | null
          generated_at: string | null
          goal_progress_percentage: number | null
          highest_weight: number | null
          id: string
          lowest_weight: number | null
          pace_status: string | null
          report_month: string
          start_body_fat: number | null
          start_weight: number | null
          total_adjustments: number | null
          total_checkins: number | null
          updated_at: string
          user_id: string
          weight_change: number | null
        }
        ComputedFields: never
        Insert: {
          ai_highlights?: Json | null
          ai_recommendations?: Json | null
          ai_summary?: string | null
          avg_daily_calories?: number | null
          avg_daily_carbs?: number | null
          avg_daily_fat?: number | null
          avg_daily_protein?: number | null
          avg_weight?: number | null
          body_fat_change?: number | null
          checkins_ahead?: number | null
          checkins_behind?: number | null
          checkins_on_track?: number | null
          created_at?: string
          daily_nutrition_data?: Json | null
          daily_weight_data?: Json | null
          days_logged?: number | null
          deficit_adjustments?: Json | null
          end_body_fat?: number | null
          end_weight?: number | null
          generated_at?: string | null
          goal_progress_percentage?: number | null
          highest_weight?: number | null
          id?: string
          lowest_weight?: number | null
          pace_status?: string | null
          report_month: string
          start_body_fat?: number | null
          start_weight?: number | null
          total_adjustments?: number | null
          total_checkins?: number | null
          updated_at?: string
          user_id: string
          weight_change?: number | null
        }
        Update: {
          ai_highlights?: Json | null
          ai_recommendations?: Json | null
          ai_summary?: string | null
          avg_daily_calories?: number | null
          avg_daily_carbs?: number | null
          avg_daily_fat?: number | null
          avg_daily_protein?: number | null
          avg_weight?: number | null
          body_fat_change?: number | null
          checkins_ahead?: number | null
          checkins_behind?: number | null
          checkins_on_track?: number | null
          created_at?: string
          daily_nutrition_data?: Json | null
          daily_weight_data?: Json | null
          days_logged?: number | null
          deficit_adjustments?: Json | null
          end_body_fat?: number | null
          end_weight?: number | null
          generated_at?: string | null
          goal_progress_percentage?: number | null
          highest_weight?: number | null
          id?: string
          lowest_weight?: number | null
          pace_status?: string | null
          report_month?: string
          start_body_fat?: number | null
          start_weight?: number | null
          total_adjustments?: number | null
          total_checkins?: number | null
          updated_at?: string
          user_id?: string
          weight_change?: number | null
        }
        Relationships: []
      }
      performance_logs: {
        Row: {
          created_at: string
          date: string
          fatigue_level: number
          id: string
          notes: string | null
          strength_level: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          fatigue_level: number
          id?: string
          notes?: string | null
          strength_level: number
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          fatigue_level?: number
          id?: string
          notes?: string | null
          strength_level?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          has_lifetime_access: boolean | null
          id: string
          stripe_customer_id: string | null
          subscription_end: string | null
          subscription_status: string | null
          subscription_tier: string | null
          suspended_at: string | null
          suspended_reason: string | null
          trial_ends_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          has_lifetime_access?: boolean | null
          id: string
          stripe_customer_id?: string | null
          subscription_end?: string | null
          subscription_status?: string | null
          subscription_tier?: string | null
          suspended_at?: string | null
          suspended_reason?: string | null
          trial_ends_at?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          has_lifetime_access?: boolean | null
          id?: string
          stripe_customer_id?: string | null
          subscription_end?: string | null
          subscription_status?: string | null
          subscription_tier?: string | null
          suspended_at?: string | null
          suspended_reason?: string | null
          trial_ends_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      progress_photos: {
        Row: {
          body_evolution_id: string | null
          created_at: string
          date: string
          file_path: string | null
          id: string
          notes: string | null
          photo_type: string
          photo_url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body_evolution_id?: string | null
          created_at?: string
          date?: string
          file_path?: string | null
          id?: string
          notes?: string | null
          photo_type: string
          photo_url: string
          user_id: string
        }
        Update: {
          body_evolution_id?: string | null
          created_at?: string
          date?: string
          file_path?: string | null
          id?: string
          notes?: string | null
          photo_type?: string
          photo_url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "progress_photos_body_evolution_id_fkey"
            columns: ["body_evolution_id"]
            isOneToOne: false
            referencedRelation: "body_evolution"
            referencedColumns: ["id"]
          },
        ]
      }
      user_configurations: {
        Row: {
          activity_level: string | null
          age: number | null
          auto_adjust_deficit: boolean | null
          bmr_source: string | null
          breakfast_carbs_pct: number
          breakfast_fat_pct: number
          breakfast_protein_pct: number
          carbs_per_kg: number
          created_at: string
          current_weight: number
          deficit_percentage: number | null
          dinner_carbs_pct: number
          dinner_fat_pct: number
          dinner_protein_pct: number
          fat_per_kg: number
          gender: string | null
          goal: string
          goal_deadline: string | null
          height: number | null
          id: string
          lunch_carbs_pct: number
          lunch_fat_pct: number
          lunch_protein_pct: number
          onboarding_completed: boolean | null
          phase_started_at: string | null
          post_workout_carbs_pct: number
          post_workout_fat_pct: number
          post_workout_protein_pct: number
          protein_per_kg: number
          snack_carbs_pct: number
          snack_fat_pct: number
          snack_protein_pct: number
          supper_carbs_pct: number | null
          supper_enabled: boolean | null
          supper_fat_pct: number | null
          supper_protein_pct: number | null
          target_body_fat: number | null
          target_weight: number | null
          tdee: number | null
          threshold_calories_high: number | null
          threshold_calories_low: number | null
          threshold_carbs_low: number | null
          threshold_protein_low: number | null
          training_days: number[] | null
          updated_at: string
          use_tdee_based_targets: boolean | null
          user_id: string
          weight_source: string | null
          weight_synced_at: string | null
        }
        ComputedFields: never
        Insert: {
          activity_level?: string | null
          age?: number | null
          auto_adjust_deficit?: boolean | null
          bmr_source?: string | null
          breakfast_carbs_pct?: number
          breakfast_fat_pct?: number
          breakfast_protein_pct?: number
          carbs_per_kg?: number
          created_at?: string
          current_weight?: number
          deficit_percentage?: number | null
          dinner_carbs_pct?: number
          dinner_fat_pct?: number
          dinner_protein_pct?: number
          fat_per_kg?: number
          gender?: string | null
          goal?: string
          goal_deadline?: string | null
          height?: number | null
          id?: string
          lunch_carbs_pct?: number
          lunch_fat_pct?: number
          lunch_protein_pct?: number
          onboarding_completed?: boolean | null
          phase_started_at?: string | null
          post_workout_carbs_pct?: number
          post_workout_fat_pct?: number
          post_workout_protein_pct?: number
          protein_per_kg?: number
          snack_carbs_pct?: number
          snack_fat_pct?: number
          snack_protein_pct?: number
          supper_carbs_pct?: number | null
          supper_enabled?: boolean | null
          supper_fat_pct?: number | null
          supper_protein_pct?: number | null
          target_body_fat?: number | null
          target_weight?: number | null
          tdee?: number | null
          threshold_calories_high?: number | null
          threshold_calories_low?: number | null
          threshold_carbs_low?: number | null
          threshold_protein_low?: number | null
          training_days?: number[] | null
          updated_at?: string
          use_tdee_based_targets?: boolean | null
          user_id: string
          weight_source?: string | null
          weight_synced_at?: string | null
        }
        Update: {
          activity_level?: string | null
          age?: number | null
          auto_adjust_deficit?: boolean | null
          bmr_source?: string | null
          breakfast_carbs_pct?: number
          breakfast_fat_pct?: number
          breakfast_protein_pct?: number
          carbs_per_kg?: number
          created_at?: string
          current_weight?: number
          deficit_percentage?: number | null
          dinner_carbs_pct?: number
          dinner_fat_pct?: number
          dinner_protein_pct?: number
          fat_per_kg?: number
          gender?: string | null
          goal?: string
          goal_deadline?: string | null
          height?: number | null
          id?: string
          lunch_carbs_pct?: number
          lunch_fat_pct?: number
          lunch_protein_pct?: number
          onboarding_completed?: boolean | null
          phase_started_at?: string | null
          post_workout_carbs_pct?: number
          post_workout_fat_pct?: number
          post_workout_protein_pct?: number
          protein_per_kg?: number
          snack_carbs_pct?: number
          snack_fat_pct?: number
          snack_protein_pct?: number
          supper_carbs_pct?: number | null
          supper_enabled?: boolean | null
          supper_fat_pct?: number | null
          supper_protein_pct?: number | null
          target_body_fat?: number | null
          target_weight?: number | null
          tdee?: number | null
          threshold_calories_high?: number | null
          threshold_calories_low?: number | null
          threshold_carbs_low?: number | null
          threshold_protein_low?: number | null
          training_days?: number[] | null
          updated_at?: string
          use_tdee_based_targets?: boolean | null
          user_id?: string
          weight_source?: string | null
          weight_synced_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weekly_checkins: {
        Row: {
          actual_weight: number | null
          adjustment_applied: boolean | null
          created_at: string | null
          deficit_after: number | null
          deficit_before: number | null
          expected_weight: number
          id: string
          notes: string | null
          pace_status: string | null
          updated_at: string | null
          user_id: string
          week_end: string
          week_start: string
          weight_deviation: number | null
        }
        ComputedFields: never
        Insert: {
          actual_weight?: number | null
          adjustment_applied?: boolean | null
          created_at?: string | null
          deficit_after?: number | null
          deficit_before?: number | null
          expected_weight: number
          id?: string
          notes?: string | null
          pace_status?: string | null
          updated_at?: string | null
          user_id: string
          week_end: string
          week_start: string
          weight_deviation?: number | null
        }
        Update: {
          actual_weight?: number | null
          adjustment_applied?: boolean | null
          created_at?: string | null
          deficit_after?: number | null
          deficit_before?: number | null
          expected_weight?: number
          id?: string
          notes?: string | null
          pace_status?: string | null
          updated_at?: string | null
          user_id?: string
          week_end?: string
          week_start?: string
          weight_deviation?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: {
        Args: { _token: string; _user_id: string }
        Returns: boolean
      }
      check_user_access: {
        Args: { _user_id: string }
        Returns: {
          access_type: string
          days_remaining: number
          has_access: boolean
          subscription_tier: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_user_suspended: { Args: { _user_id: string }; Returns: boolean }
      validate_invitation: {
        Args: { _token: string }
        Returns: {
          email: string
          invited_name: string
          is_valid: boolean
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
