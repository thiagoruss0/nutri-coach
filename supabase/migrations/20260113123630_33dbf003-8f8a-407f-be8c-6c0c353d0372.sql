-- Add 'supper' to the meal_type check constraint
ALTER TABLE public.consumed_meals DROP CONSTRAINT consumed_meals_meal_type_check;

ALTER TABLE public.consumed_meals ADD CONSTRAINT consumed_meals_meal_type_check 
  CHECK (meal_type = ANY (ARRAY['post_workout'::text, 'breakfast'::text, 'lunch'::text, 'snack'::text, 'dinner'::text, 'supper'::text]));