-- Add phase_started_at column to track when user entered current phase
ALTER TABLE user_configurations 
ADD COLUMN phase_started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();