import { useState, useMemo } from 'react';
import { formatLocalDate } from '@/hooks/useLocalDate';
import { Camera, Plus, Trash2, ZoomIn, ImageOff, TrendingDown, TrendingUp, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useProgressPhotos, PhotoType, ProgressPhoto } from '@/hooks/useProgressPhotos';
import { PhotoUploadDialog } from './PhotoUploadDialog';
import { PhotoAIAnalysis } from './PhotoAIAnalysis';
import { PhotoComparisonSlider } from './PhotoComparisonSlider';

interface PhotoComparisonCardProps {
  bodyEvolutionRecords?: Array<{
    date: string;
    weight: number;
    body_fat_percentage: number | null;
    muscle_mass: number | null;
  }>;
}

const photoTypeLabels: Record<PhotoType, string> = {
  front: 'Frente',
  side: 'Lado',
  back: 'Costas',
};

type ViewMode = 'grid' | 'slider';

export function PhotoComparisonCard({ bodyEvolutionRecords = [] }: PhotoComparisonCardProps) {
  const {
    photos,
    isLoading,
    getDatesWithPhotos,
    getPhotoForDateAndType,
    deletePhoto,
  } = useProgressPhotos();

  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedPhotoType, setSelectedPhotoType] = useState<PhotoType>('front');
  const [date1, setDate1] = useState<string>('');
  const [date2, setDate2] = useState<string>('');
  const [zoomPhoto, setZoomPhoto] = useState<ProgressPhoto | null>(null);
  const [deleteConfirmPhoto, setDeleteConfirmPhoto] = useState<ProgressPhoto | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const datesWithPhotos = useMemo(() => getDatesWithPhotos(), [photos]);

  // Auto-select dates when photos become available
  useMemo(() => {
    if (datesWithPhotos.length >= 2 && !date1 && !date2) {
      setDate1(datesWithPhotos[datesWithPhotos.length - 1]); // oldest
      setDate2(datesWithPhotos[0]); // newest
    } else if (datesWithPhotos.length === 1 && !date1 && !date2) {
      // Quando só há uma data, definir ambas explicitamente
      setDate1(datesWithPhotos[0]);
      setDate2(datesWithPhotos[0]);
    }
  }, [datesWithPhotos, date1, date2]);

  // Auto-order dates: ensure date1 (before) is always earlier than date2 (after)
  const handleDate1Change = (newDate: string) => {
    if (date2 && newDate > date2) {
      // Swap: new date1 becomes date2, old date2 becomes date1
      setDate1(date2);
      setDate2(newDate);
    } else {
      setDate1(newDate);
    }
  };

  const handleDate2Change = (newDate: string) => {
    if (date1 && newDate < date1) {
      // Swap: new date2 becomes date1, old date1 becomes date2
      setDate2(date1);
      setDate1(newDate);
    } else {
      setDate2(newDate);
    }
  };

  const photo1 = date1 ? getPhotoForDateAndType(date1, selectedPhotoType) : undefined;
  const photo2 = date2 ? getPhotoForDateAndType(date2, selectedPhotoType) : undefined;

  const evolution1 = bodyEvolutionRecords.find(r => r.date === date1);
  const evolution2 = bodyEvolutionRecords.find(r => r.date === date2);

  const weightDiff = evolution1 && evolution2 ? evolution2.weight - evolution1.weight : null;
  const fatDiff = evolution1?.body_fat_percentage && evolution2?.body_fat_percentage
    ? evolution2.body_fat_percentage - evolution1.body_fat_percentage
    : null;

  const formatDate = (dateStr: string) => formatLocalDate(dateStr, "dd/MM/yyyy");

  const handleDeleteConfirm = async () => {
    if (deleteConfirmPhoto) {
      await deletePhoto.mutateAsync(deleteConfirmPhoto.id);
      setDeleteConfirmPhoto(null);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Comparação de Fotos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 flex items-center justify-center text-muted-foreground">
            Carregando...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Comparação de Fotos
          </CardTitle>
          <div className="flex items-center gap-2">
            <ToggleGroup
              type="single"
              value={viewMode}
              onValueChange={(value) => value && setViewMode(value as ViewMode)}
              className="hidden sm:flex"
            >
              <ToggleGroupItem value="grid" aria-label="Visualização em grade" size="sm">
                <LayoutGrid className="h-4 w-4" />
              </ToggleGroupItem>
              <ToggleGroupItem value="slider" aria-label="Visualização em slider" size="sm">
                <SlidersHorizontal className="h-4 w-4" />
              </ToggleGroupItem>
            </ToggleGroup>
            <Button size="sm" onClick={() => setUploadDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Adicionar Foto</span>
              <span className="sm:hidden">Foto</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {photos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Camera className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="mb-4">Nenhuma foto de progresso adicionada ainda</p>
              <Button variant="outline" onClick={() => setUploadDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Primeira Foto
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Photo Type Tabs */}
              <Tabs
                value={selectedPhotoType}
                onValueChange={(v) => setSelectedPhotoType(v as PhotoType)}
              >
                <TabsList className="grid w-full grid-cols-3">
                  {Object.entries(photoTypeLabels).map(([value, label]) => (
                    <TabsTrigger key={value} value={value}>
                      {label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              {/* Single date warning */}
              {datesWithPhotos.length === 1 && (
                <div className="bg-muted/50 rounded-lg p-4 text-center text-sm text-muted-foreground">
                  <p>Adicione fotos de outras datas para comparar sua evolução.</p>
                </div>
              )}

              {/* Date Selectors */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">
                    Data Inicial (Antes)
                  </label>
                  <Select value={date1} onValueChange={handleDate1Change}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar data" />
                    </SelectTrigger>
                    <SelectContent>
                      {datesWithPhotos.map((date) => (
                        <SelectItem key={date} value={date}>
                          {formatDate(date)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">
                    Data Final (Depois)
                  </label>
                  <Select value={date2} onValueChange={handleDate2Change}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecionar data" />
                    </SelectTrigger>
                    <SelectContent>
                      {datesWithPhotos
                        .filter(date => datesWithPhotos.length === 1 || date !== date1)
                        .map((date) => (
                          <SelectItem key={date} value={date}>
                            {formatDate(date)}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Photo Comparison */}
              {viewMode === 'slider' && photo1 && photo2 ? (
                <div className="space-y-2">
                  <PhotoComparisonSlider
                    beforeImageUrl={photo1.photo_url}
                    afterImageUrl={photo2.photo_url}
                    beforeLabel={formatDate(date1)}
                    afterLabel={formatDate(date2)}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    {evolution1 && (
                      <div className="text-center text-sm">
                        <p className="font-medium">{evolution1.weight} kg</p>
                        {evolution1.body_fat_percentage && (
                          <p className="text-muted-foreground">
                            {evolution1.body_fat_percentage}% gordura
                          </p>
                        )}
                      </div>
                    )}
                    {evolution2 && (
                      <div className="text-center text-sm">
                        <p className="font-medium">{evolution2.weight} kg</p>
                        {evolution2.body_fat_percentage && (
                          <p className="text-muted-foreground">
                            {evolution2.body_fat_percentage}% gordura
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {/* Photo 1 */}
                  <div className="space-y-2">
                    <div className="relative aspect-[3/4] bg-muted rounded-lg overflow-hidden">
                      {photo1 ? (
                        <>
                          <img
                            src={photo1.photo_url}
                            alt={`Foto ${photoTypeLabels[selectedPhotoType]} - ${formatDate(date1)}`}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute bottom-2 right-2 flex gap-1">
                            <Button
                              size="icon"
                              variant="secondary"
                              className="h-8 w-8"
                              onClick={() => setZoomPhoto(photo1)}
                            >
                              <ZoomIn className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="destructive"
                              className="h-8 w-8"
                              onClick={() => setDeleteConfirmPhoto(photo1)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
                          <ImageOff className="h-8 w-8 mb-2" />
                          <p className="text-xs text-center px-2">
                            {date1
                              ? `Sem foto de ${photoTypeLabels[selectedPhotoType].toLowerCase()}`
                              : 'Selecione uma data'}
                          </p>
                        </div>
                      )}
                    </div>
                    {evolution1 && (
                      <div className="text-center text-sm">
                        <p className="font-medium">{evolution1.weight} kg</p>
                        {evolution1.body_fat_percentage && (
                          <p className="text-muted-foreground">
                            {evolution1.body_fat_percentage}% gordura
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Photo 2 */}
                  <div className="space-y-2">
                    <div className="relative aspect-[3/4] bg-muted rounded-lg overflow-hidden">
                      {photo2 ? (
                        <>
                          <img
                            src={photo2.photo_url}
                            alt={`Foto ${photoTypeLabels[selectedPhotoType]} - ${formatDate(date2)}`}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute bottom-2 right-2 flex gap-1">
                            <Button
                              size="icon"
                              variant="secondary"
                              className="h-8 w-8"
                              onClick={() => setZoomPhoto(photo2)}
                            >
                              <ZoomIn className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="destructive"
                              className="h-8 w-8"
                              onClick={() => setDeleteConfirmPhoto(photo2)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
                          <ImageOff className="h-8 w-8 mb-2" />
                          <p className="text-xs text-center px-2">
                            {date2
                              ? `Sem foto de ${photoTypeLabels[selectedPhotoType].toLowerCase()}`
                              : 'Selecione uma data'}
                          </p>
                        </div>
                      )}
                    </div>
                    {evolution2 && (
                      <div className="text-center text-sm">
                        <p className="font-medium">{evolution2.weight} kg</p>
                        {evolution2.body_fat_percentage && (
                          <p className="text-muted-foreground">
                            {evolution2.body_fat_percentage}% gordura
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Difference Summary */}
              {weightDiff !== null && (
                <div className="flex justify-center gap-4 pt-2">
                  <Badge
                    variant={weightDiff <= 0 ? 'default' : 'secondary'}
                    className="flex items-center gap-1"
                  >
                    {weightDiff <= 0 ? (
                      <TrendingDown className="h-3 w-3" />
                    ) : (
                      <TrendingUp className="h-3 w-3" />
                    )}
                    {weightDiff > 0 ? '+' : ''}
                    {weightDiff.toFixed(1)} kg
                  </Badge>
                  {fatDiff !== null && (
                    <Badge
                      variant={fatDiff <= 0 ? 'default' : 'secondary'}
                      className="flex items-center gap-1"
                    >
                      {fatDiff <= 0 ? (
                        <TrendingDown className="h-3 w-3" />
                      ) : (
                        <TrendingUp className="h-3 w-3" />
                      )}
                      {fatDiff > 0 ? '+' : ''}
                      {fatDiff.toFixed(1)}% gordura
                    </Badge>
                  )}
                </div>
              )}

              {/* AI Photo Analysis */}
              {photo1 && photo2 && (
                <PhotoAIAnalysis
                  beforeImageUrl={photo1.photo_url}
                  afterImageUrl={photo2.photo_url}
                  photoType={selectedPhotoType}
                  beforeData={evolution1}
                  afterData={evolution2}
                />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upload Dialog */}
      <PhotoUploadDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
      />

      {/* Zoom Dialog */}
      <Dialog open={!!zoomPhoto} onOpenChange={() => setZoomPhoto(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {zoomPhoto && `${photoTypeLabels[zoomPhoto.photo_type]} - ${formatDate(zoomPhoto.date)}`}
            </DialogTitle>
          </DialogHeader>
          {zoomPhoto && (
            <div className="relative">
              <img
                src={zoomPhoto.photo_url}
                alt="Foto ampliada"
                className="w-full h-auto max-h-[70vh] object-contain rounded-lg"
              />
              {zoomPhoto.notes && (
                <p className="mt-2 text-sm text-muted-foreground">
                  {zoomPhoto.notes}
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteConfirmPhoto}
        onOpenChange={() => setDeleteConfirmPhoto(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover foto?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. A foto será removida permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
