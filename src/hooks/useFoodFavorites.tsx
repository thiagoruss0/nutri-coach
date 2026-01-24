import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Food } from './useFoods';
import { toast } from 'sonner';
import { createLogger } from '@/utils/logger';

const log = createLogger('FoodFavorites');

interface FoodFavorite {
  id: string;
  user_id: string;
  food_id: string;
  created_at: string;
  foods: Food;
}

export function useFoodFavorites() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch all user favorites with food details
  const { data: favorites = [], isLoading } = useQuery({
    queryKey: ['food-favorites', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('food_favorites')
        .select(`
          id,
          user_id,
          food_id,
          created_at,
          foods (*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        log.error('Error fetching favorites:', error);
        throw error;
      }

      return (data || []) as FoodFavorite[];
    },
    enabled: !!user,
  });

  // Add favorite mutation
  const addFavorite = useMutation({
    mutationFn: async (foodId: string) => {
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('food_favorites')
        .insert({ user_id: user.id, food_id: foodId });

      if (error) {
        // Handle duplicate gracefully
        if (error.code === '23505') {
          log.log('Food already in favorites');
          return;
        }
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['food-favorites'] });
      toast.success('Adicionado aos favoritos');
    },
    onError: (error) => {
      log.error('Error adding favorite:', error);
      toast.error('Erro ao adicionar favorito');
    },
  });

  // Remove favorite mutation
  const removeFavorite = useMutation({
    mutationFn: async (foodId: string) => {
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('food_favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('food_id', foodId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['food-favorites'] });
      toast.success('Removido dos favoritos');
    },
    onError: (error) => {
      log.error('Error removing favorite:', error);
      toast.error('Erro ao remover favorito');
    },
  });

  // Check if a food is favorited
  const isFavorite = (foodId: string): boolean => {
    return favorites.some((f) => f.food_id === foodId);
  };

  // Toggle favorite status
  const toggleFavorite = (foodId: string) => {
    if (isFavorite(foodId)) {
      removeFavorite.mutate(foodId);
    } else {
      addFavorite.mutate(foodId);
    }
  };

  // Get favorite foods only
  const favoriteFoods = favorites
    .filter((f) => f.foods)
    .map((f) => f.foods);

  return {
    favorites,
    favoriteFoods,
    isLoading,
    isFavorite,
    toggleFavorite,
    addFavorite,
    removeFavorite,
  };
}
