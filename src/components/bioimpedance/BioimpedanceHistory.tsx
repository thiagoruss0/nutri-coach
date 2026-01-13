import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, Loader2, Upload, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { BodyEvolution } from './types';

interface BioimpedanceHistoryProps {
  records: BodyEvolution[];
  isLoading: boolean;
  onDelete: (id: string) => void;
}

export function BioimpedanceHistory({ records, isLoading, onDelete }: BioimpedanceHistoryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-xl flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          Histórico de Exames
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : records.length === 0 ? (
          <div className="text-center py-8">
            <Upload className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhum exame registrado</p>
            <p className="text-sm text-muted-foreground">
              Faça upload do seu primeiro relatório de bioimpedância
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Fonte</TableHead>
                  <TableHead className="text-right">Peso</TableHead>
                  <TableHead className="text-right">Gordura</TableHead>
                  <TableHead className="text-right">Músculo</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                  <TableHead className="w-[60px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...records].reverse().map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="font-medium">
                      {format(parseISO(record.date), 'dd/MM/yyyy', { locale: ptBR })}
                    </TableCell>
                    <TableCell>
                      {record.report_source ? (
                        <Badge variant="secondary">{record.report_source}</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">{record.weight} kg</TableCell>
                    <TableCell className="text-right">
                      {record.body_fat_percentage ? `${record.body_fat_percentage}%` : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      {record.muscle_mass || record.skeletal_muscle_mass 
                        ? `${record.muscle_mass || record.skeletal_muscle_mass} kg` 
                        : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      {record.inbody_score ?? '-'}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(record.id)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
