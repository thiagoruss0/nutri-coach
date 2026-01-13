import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { createLogger } from '@/utils/logger';

const log = createLogger('ProgressPhotos');

export type PhotoType = 'front' | 'side' | 'back';

export interface ProgressPhoto {
  id: string;
  user_id: string;
  date: string;
  photo_type: PhotoType;
  photo_url: string;
  body_evolution_id: string | null;
  notes: string | null;
  created_at: string;
}

export interface PhotosByDate {
  date: string;
  photos: ProgressPhoto[];
  bodyEvolution?: {
    weight: number;
    body_fat_percentage: number | null;
    muscle_mass: number | null;
  };
}

export function useProgressPhotos() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [uploadProgress, setUploadProgress] = useState(0);

  const { data: photos = [], isLoading, refetch } = useQuery({
    queryKey: ['progress-photos', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('progress_photos')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      if (error) throw error;
      return data as ProgressPhoto[];
    },
    enabled: !!user?.id,
  });

  const { data: photosByDate = [] } = useQuery({
    queryKey: ['progress-photos-by-date', user?.id, photos],
    queryFn: async () => {
      if (!user?.id || photos.length === 0) return [];

      // Get unique dates
      const uniqueDates = [...new Set(photos.map(p => p.date))].sort((a, b) => 
        new Date(b).getTime() - new Date(a).getTime()
      );

      // Fetch body evolution data for these dates
      const { data: evolutionData } = await supabase
        .from('body_evolution')
        .select('date, weight, body_fat_percentage, muscle_mass')
        .eq('user_id', user.id)
        .in('date', uniqueDates);

      const evolutionByDate = new Map(
        evolutionData?.map(e => [e.date, e]) || []
      );

      return uniqueDates.map(date => ({
        date,
        photos: photos.filter(p => p.date === date),
        bodyEvolution: evolutionByDate.get(date),
      }));
    },
    enabled: !!user?.id && photos.length > 0,
  });

  const uploadPhoto = useMutation({
    mutationFn: async ({
      file,
      date,
      photoType,
      notes,
    }: {
      file: File;
      date: string;
      photoType: PhotoType;
      notes?: string;
    }) => {
      if (!user?.id) throw new Error('User not authenticated');

      setUploadProgress(0);

      // Create unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${date}_${photoType}_${Date.now()}.${fileExt}`;

      // Upload to storage
      setUploadProgress(30);
      const { error: uploadError } = await supabase.storage
        .from('progress-photos')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      setUploadProgress(70);

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('progress-photos')
        .getPublicUrl(fileName);

      // Find matching body evolution record
      const { data: evolutionRecord } = await supabase
        .from('body_evolution')
        .select('id')
        .eq('user_id', user.id)
        .eq('date', date)
        .maybeSingle();

      // Insert record
      const { data, error } = await supabase
        .from('progress_photos')
        .insert({
          user_id: user.id,
          date,
          photo_type: photoType,
          photo_url: urlData.publicUrl,
          body_evolution_id: evolutionRecord?.id || null,
          notes: notes || null,
        })
        .select()
        .single();

      if (error) throw error;

      setUploadProgress(100);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['progress-photos'] });
      toast.success('Foto enviada com sucesso!');
      setUploadProgress(0);
    },
    onError: (error) => {
      log.error('Error uploading photo:', error);
      toast.error('Erro ao enviar foto');
      setUploadProgress(0);
    },
  });

  const deletePhoto = useMutation({
    mutationFn: async (photoId: string) => {
      if (!user?.id) throw new Error('User not authenticated');

      // Get photo info first
      const photo = photos.find(p => p.id === photoId);
      if (!photo) throw new Error('Photo not found');

      // Extract file path from URL
      const urlParts = photo.photo_url.split('/');
      const filePath = urlParts.slice(-2).join('/');

      // Delete from storage
      await supabase.storage
        .from('progress-photos')
        .remove([filePath]);

      // Delete from database
      const { error } = await supabase
        .from('progress_photos')
        .delete()
        .eq('id', photoId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['progress-photos'] });
      toast.success('Foto removida com sucesso!');
    },
    onError: (error) => {
      log.error('Error deleting photo:', error);
      toast.error('Erro ao remover foto');
    },
  });

  const getDatesWithPhotos = () => {
    return [...new Set(photos.map(p => p.date))].sort((a, b) => 
      new Date(b).getTime() - new Date(a).getTime()
    );
  };

  const getPhotosForDate = (date: string) => {
    return photos.filter(p => p.date === date);
  };

  const getPhotoForDateAndType = (date: string, type: PhotoType) => {
    return photos.find(p => p.date === date && p.photo_type === type);
  };

  return {
    photos,
    photosByDate,
    isLoading,
    uploadProgress,
    uploadPhoto,
    deletePhoto,
    refetch,
    getDatesWithPhotos,
    getPhotosForDate,
    getPhotoForDateAndType,
  };
}
