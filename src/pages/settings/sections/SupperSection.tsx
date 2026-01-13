import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Moon } from 'lucide-react';

interface SupperSectionProps {
  supperEnabled: boolean;
  onSupperChange: (value: boolean) => void;
}

export function SupperSection({
  supperEnabled,
  onSupperChange,
}: SupperSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <Moon className="w-5 h-5 text-secondary" />
          Ceia (Opcional)
        </CardTitle>
        <CardDescription>
          Habilite a ceia como refeição adicional após o jantar
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4">
          <Switch
            checked={supperEnabled}
            onCheckedChange={onSupperChange}
          />
          <span className="text-sm text-muted-foreground">
            {supperEnabled ? 'Ceia habilitada' : 'Ceia desabilitada'}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
