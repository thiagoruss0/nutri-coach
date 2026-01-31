import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { RefreshCw, Mail, Plus, Clock, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { InviteUserDialog } from '@/components/admin/InviteUserDialog';

interface Invitation {
  id: string;
  email: string;
  invited_name: string | null;
  token: string;
  invited_by: string;
  invited_by_name: string;
  personal_message: string | null;
  status: string;
  computed_status: string;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
}

export default function AdminInvites() {
  const { toast } = useToast();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    fetchInvitations();
  }, []);

  const fetchInvitations = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase.functions.invoke('admin-get-invites');

      if (error) throw error;

      setInvitations(data.invitations || []);
    } catch (error) {
      console.error('Error fetching invitations:', error);
      toast({
        title: 'Erro ao carregar convites',
        description: 'Não foi possível carregar a lista de convites.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendInvite = async (data: { email: string; name?: string; message?: string }) => {
    try {
      setIsSending(true);
      const { data: result, error } = await supabase.functions.invoke('admin-send-invite', {
        body: {
          email: data.email,
          name: data.name,
          message: data.message,
          appUrl: window.location.origin,
        },
      });

      if (error) throw error;

      if (result.error) {
        throw new Error(result.error);
      }

      toast({
        title: 'Convite enviado!',
        description: result.message || 'O convite foi enviado com sucesso.',
      });

      setDialogOpen(false);
      fetchInvitations();
    } catch (error) {
      console.error('Error sending invite:', error);
      toast({
        title: 'Erro ao enviar convite',
        description: error instanceof Error ? error.message : 'Não foi possível enviar o convite.',
        variant: 'destructive',
      });
    } finally {
      setIsSending(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="secondary" className="gap-1">
            <Clock className="h-3 w-3" /> Pendente
          </Badge>
        );
      case 'accepted':
        return (
          <Badge variant="default" className="gap-1 bg-green-600">
            <CheckCircle className="h-3 w-3" /> Aceito
          </Badge>
        );
      case 'expired':
        return (
          <Badge variant="outline" className="gap-1 text-muted-foreground">
            <XCircle className="h-3 w-3" /> Expirado
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="h-3 w-3" /> Cancelado
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Convites</h1>
          <p className="text-muted-foreground">
            Gerencie convites para novos usuários
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchInvitations} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Convite
          </Button>
        </div>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Convidado por</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Expira em</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  Carregando convites...
                </TableCell>
              </TableRow>
            ) : invitations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  <div className="flex flex-col items-center gap-2">
                    <Mail className="h-8 w-8 text-muted-foreground/50" />
                    <span>Nenhum convite enviado ainda</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              invitations.map((invite) => (
                <TableRow key={invite.id}>
                  <TableCell className="font-medium">{invite.email}</TableCell>
                  <TableCell>{invite.invited_name || '-'}</TableCell>
                  <TableCell>{getStatusBadge(invite.computed_status)}</TableCell>
                  <TableCell>{invite.invited_by_name}</TableCell>
                  <TableCell>
                    {format(new Date(invite.created_at), "dd/MM/yyyy", { locale: ptBR })}
                  </TableCell>
                  <TableCell>
                    {invite.computed_status === 'pending' 
                      ? format(new Date(invite.expires_at), "dd/MM/yyyy HH:mm", { locale: ptBR })
                      : '-'
                    }
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <InviteUserDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSendInvite={handleSendInvite}
        isLoading={isSending}
      />
    </div>
  );
}
