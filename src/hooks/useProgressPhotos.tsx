import { useState, useCallback } from 'react';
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
  file_path: string | null;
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

// Cache para signed URLs (evita gerar múltiplas vezes)
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();
const SIGNED_URL_DURATION = 3600; // 1 hora em segundos
const CACHE_BUFFER = 300; // 5 minutos de buffer antes de expirar

/**
 * Extrai o caminho do arquivo de uma URL pública antiga
 * para compatibilidade com dados existentes
 */
const extractFilePath = (url: string): string => {
  if (!url) return '';
  const match = url.match(/progress-photos\/([^?]+)/);
  return match ? match[1] : '';
};

/**
 * Gera uma signed URL com cache para evitar chamadas desnecessárias
 */
const generateSignedUrl = async (filePath: string): Promise<string | null> => {
  if (!filePath) return null;

  const now = Date.now();
  const cached = signedUrlCache.get(filePath);
  
  // Retorna do cache se ainda válido (com buffer de 5 min)
  if (cached && cached.expiresAt > now + CACHE_BUFFER * 1000) {
    return cached.url;
  }

  try {
    const { data, error } = await supabase.storage
      .from('progress-photos')
      .createSignedUrl(filePath, SIGNED_URL_DURATION);

    if (error) {
      log.error('Error generating signed URL:', error);
      return null;
    }

    // Armazena no cache
    signedUrlCache.set(filePath, {
      url: data.signedUrl,
      expiresAt: now + SIGNED_URL_DURATION * 1000,
    });

    return data.signedUrl;
  } catch (error) {
    log.error('Exception generating signed URL:', error);
    return null;
  }
};

export function useProgressPhotos() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [uploadProgress, setUploadProgress] = useState(0);

  // Função exposta para componentes gerarem signed URLs sob demanda
  const getSignedUrl = useCallback(async (photo: ProgressPhoto): Promise<string | null> => {
    const filePath = photo.file_path || extractFilePath(photo.photo_url);
    return generateSignedUrl(filePath);
  }, []);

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

      // Gerar signed URLs para cada foto
      const photosWithSignedUrls = await Promise.all(
        (data || []).map(async (photo) => {
          const filePath = photo.file_path || extractFilePath(photo.photo_url);
          const signedUrl = await generateSignedUrl(filePath);
          
          return {
            ...photo,
            photo_url: signedUrl || photo.photo_url, // Fallback para URL antiga se falhar
            file_path: filePath, // Garantir que file_path está preenchido
          } as ProgressPhoto;
        })
      );

      return photosWithSignedUrls;
    },
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 30, // 30 minutos - signed URLs duram 1h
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

      // Gerar signed URL para uso imediato
      const signedUrl = await generateSignedUrl(fileName);

      // Find matching body evolution record
      const { data: evolutionRecord } = await supabase
        .from('body_evolution')
        .select('id')
        .eq('user_id', user.id)
        .eq('date', date)
        .maybeSingle();

      // Insert record - salvar file_path em vez de URL pública
      const { data, error } = await supabase
        .from('progress_photos')
        .insert({
          user_id: user.id,
          date,
          photo_type: photoType,
          file_path: fileName, // Novo: salvar caminho do arquivo
          photo_url: signedUrl || '', // Signed URL para compatibilidade
          body_evolution_id: evolutionRecord?.id || null,
          notes: notes || null,
        })
        .select()
        .single();

      if (error) throw error;

      setUploadProgress(100);
      return { ...data, photo_url: signedUrl || data.photo_url };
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

      // Usar file_path diretamente ou extrair da URL
      const filePath = photo.file_path || extractFilePath(photo.photo_url);

      if (filePath) {
        // Delete from storage
        await supabase.storage
          .from('progress-photos')
          .remove([filePath]);

        // Limpar do cache
        signedUrlCache.delete(filePath);
      }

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
    getSignedUrl, // Novo: para componentes que precisam renovar URLs
  };
}
