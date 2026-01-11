-- Add onboarding_completed flag to user_configurations
ALTER TABLE user_configurations
ADD COLUMN onboarding_completed boolean DEFAULT false;