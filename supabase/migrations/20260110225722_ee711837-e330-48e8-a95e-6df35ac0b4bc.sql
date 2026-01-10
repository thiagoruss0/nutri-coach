-- Add goal fields to user_configurations for weight and body fat targets
ALTER TABLE public.user_configurations
ADD COLUMN IF NOT EXISTS target_weight numeric DEFAULT NULL,
ADD COLUMN IF NOT EXISTS target_body_fat numeric DEFAULT NULL,
ADD COLUMN IF NOT EXISTS goal_deadline date DEFAULT NULL;