-- Add TDEE-based target calculation fields to user_configurations
ALTER TABLE public.user_configurations
ADD COLUMN IF NOT EXISTS tdee numeric DEFAULT NULL,
ADD COLUMN IF NOT EXISTS activity_level text DEFAULT 'moderate',
ADD COLUMN IF NOT EXISTS bmr_source text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS deficit_percentage numeric DEFAULT 0.20,
ADD COLUMN IF NOT EXISTS use_tdee_based_targets boolean DEFAULT false;