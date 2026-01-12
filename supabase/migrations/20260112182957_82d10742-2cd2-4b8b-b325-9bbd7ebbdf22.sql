-- Add weight source tracking fields
ALTER TABLE user_configurations 
ADD COLUMN weight_source text DEFAULT 'manual',
ADD COLUMN weight_synced_at timestamp with time zone;