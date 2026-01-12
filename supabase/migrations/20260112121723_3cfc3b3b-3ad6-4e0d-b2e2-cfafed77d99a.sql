-- Remove old constraint that's missing MANTER
ALTER TABLE user_configurations 
DROP CONSTRAINT IF EXISTS user_configurations_goal_check;

-- Add new constraint with all three valid goals
ALTER TABLE user_configurations 
ADD CONSTRAINT user_configurations_goal_check 
CHECK (goal = ANY (ARRAY['CUT'::text, 'MANTER'::text, 'GANHO'::text]));