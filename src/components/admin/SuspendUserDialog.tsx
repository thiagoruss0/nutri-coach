import { useState } from 'react';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Ban } from 'lucide-react';
import { AdminUser } from './UserTable';

interface SuspendUserDialogProps {
  user: AdminUser | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => Promise<void>;
  isLoading: boolean;
}

export function SuspendUserDialog({ 
  user, 
  open, 
  onOpenChange, 
  onConfirm,
  isLoading 
}: SuspendUserDialogProps) {
  const [reason, setReason] = useState('');

  const handleConfirm = async () => {
    await onConfirm(reason || 'Conta suspensa pelo administrador');
    setReason('');
  };

  if (!user) return null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Ban className="h-5 w-5 text-destructive" />
            Suspender Conta
          </AlertDialogTitle>
          <AlertDialogDescription>
            Você está prestes a suspender a conta de <strong>{user.email}</strong>.
            <br /><br />
            O usuário não conseguirá fazer login enquanto estiver suspenso, mas todos os seus dados serão mantidos.
          </AlertDialogDescription>
        </AlertDialogHeader>
        
        <div className="space-y-2 py-2">
          <Label htmlFor="suspend-reason">Motivo da suspensão (opcional)</Label>
          <Textarea
            id="suspend-reason"
            placeholder="Ex: Violação dos termos de uso..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancelar</AlertDialogCancel>
          <AlertDialogAction 
            onClick={handleConfirm} 
            disabled={isLoading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isLoading ? 'Suspendendo...' : 'Suspender Conta'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
