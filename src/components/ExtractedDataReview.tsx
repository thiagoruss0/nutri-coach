import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Edit2, AlertTriangle, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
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

interface ExtractedData {
  report_source: string | null;
  date: string | null;
  weight: number | null;
  body_fat_percentage: number | null;
  skeletal_muscle_mass: number | null;
  muscle_mass: number | null;
  body_water: number | null;
  protein_mass: number | null;
  mineral_mass: number | null;
  bmi: number | null;
  bmr: number | null;
  visceral_fat_level: number | null;
  inbody_score: number | null;
}

interface ExtractedDataReviewProps {
  data: ExtractedData;
  validationWarnings?: string[];
  existingRecordDate?: string | null;
  onConfirm: (data: ExtractedData) => void;
  onCancel: () => void;
  saving: boolean;
}

export function ExtractedDataReview({ 
  data, 
  validationWarnings = [], 
  existingRecordDate,
  onConfirm, 
  onCancel, 
  saving 
}: ExtractedDataReviewProps) {
  const [editedData, setEditedData] = useState<ExtractedData>({
    ...data,
    date: data.date || format(new Date(), 'yyyy-MM-dd'),
  });
  const [isEditing, setIsEditing] = useState(false);
  const [showReplaceDialog, setShowReplaceDialog] = useState(false);

  const updateField = (field: keyof ExtractedData, value: string | number | null) => {
    setEditedData(prev => ({ ...prev, [field]: value }));
  };

  const fields: { key: keyof ExtractedData; label: string; unit: string; type: 'number' | 'text' | 'date' }[] = [
    { key: 'date', label: 'Data', unit: '', type: 'date' },
    { key: 'weight', label: 'Peso', unit: 'kg', type: 'number' },
    { key: 'body_fat_percentage', label: 'Gordura Corporal', unit: '%', type: 'number' },
    { key: 'skeletal_muscle_mass', label: 'Massa Muscular Esquelética', unit: 'kg', type: 'number' },
    { key: 'muscle_mass', label: 'Massa Magra Total', unit: 'kg', type: 'number' },
    { key: 'body_water', label: 'Água Corporal', unit: 'L', type: 'number' },
    { key: 'protein_mass', label: 'Proteína', unit: 'kg', type: 'number' },
    { key: 'mineral_mass', label: 'Minerais', unit: 'kg', type: 'number' },
    { key: 'bmi', label: 'IMC', unit: 'kg/m²', type: 'number' },
    { key: 'bmr', label: 'Taxa Metabólica Basal', unit: 'kcal', type: 'number' },
    { key: 'visceral_fat_level', label: 'Nível Gordura Visceral', unit: '', type: 'number' },
    { key: 'inbody_score', label: 'Pontuação', unit: '/100', type: 'number' },
  ];

  const filledFields = fields.filter(f => editedData[f.key] !== null && editedData[f.key] !== undefined);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-success" />
            <CardTitle className="font-display text-xl">Dados Extraídos</CardTitle>
          </div>
          {editedData.report_source && (
            <Badge variant="secondary">{editedData.report_source}</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {existingRecordDate && (
          <div className="bg-warning/10 border border-warning/30 rounded-lg p-3">
            <p className="text-sm font-medium text-warning flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Registro existente será substituído
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Já existe um exame salvo para {format(new Date(existingRecordDate + 'T12:00:00'), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}. 
              Ao confirmar, os dados anteriores serão substituídos.
            </p>
          </div>
        )}

        {validationWarnings.length > 0 && (
          <div className="bg-warning/10 border border-warning/30 rounded-lg p-3">
            <p className="text-sm font-medium text-warning flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Avisos de validação:
            </p>
            <ul className="text-xs text-muted-foreground mt-2 space-y-1">
              {validationWarnings.map((warning, i) => (
                <li key={i}>• {warning}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-between mb-2">
          <p className="text-sm text-muted-foreground">
            {filledFields.length} campos detectados
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
          >
            <Edit2 className="w-4 h-4 mr-1" />
            {isEditing ? 'Concluir edição' : 'Editar valores'}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {fields.map(field => {
            const value = editedData[field.key];
            if (!isEditing && (value === null || value === undefined)) return null;

            return (
              <div key={field.key} className="space-y-1">
                <Label className="text-xs text-muted-foreground">{field.label}</Label>
                {isEditing ? (
                  <Input
                    type={field.type}
                    value={value ?? ''}
                    onChange={(e) => {
                      const newValue = field.type === 'number'
                        ? (e.target.value ? parseFloat(e.target.value) : null)
                        : e.target.value || null;
                      updateField(field.key, newValue);
                    }}
                    className="h-9"
                  />
                ) : (
                  <p className="font-medium">
                    {field.type === 'date' && value
                      ? format(new Date(value as string), 'dd/MM/yyyy')
                      : value}
                    {value !== null && field.unit && ` ${field.unit}`}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex gap-2 pt-4">
          <Button variant="outline" onClick={onCancel} className="flex-1" disabled={saving}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              if (existingRecordDate) {
                setShowReplaceDialog(true);
              } else {
                onConfirm(editedData);
              }
            }}
            className="flex-1 gradient-primary"
            disabled={!editedData.weight || saving}
          >
            {saving ? 'Salvando...' : existingRecordDate ? 'Substituir Dados' : 'Salvar Registro'}
          </Button>
        </div>

        <AlertDialog open={showReplaceDialog} onOpenChange={setShowReplaceDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Substituir exame existente?</AlertDialogTitle>
              <AlertDialogDescription>
                Já existe um exame salvo para esta data. Ao confirmar, todos os dados do exame anterior serão substituídos pelos novos dados extraídos. Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => onConfirm(editedData)}
                className="bg-warning hover:bg-warning/90"
              >
                Sim, substituir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
