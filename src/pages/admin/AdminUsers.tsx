import { useEffect, useState } from 'react';
import { UserTable, AdminUser, SuspendUserDialog } from '@/components/admin';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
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
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { UserDetailSheet } from '@/components/admin/UserDetailSheet';

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);
  const [lifetimeDialogOpen, setLifetimeDialogOpen] = useState(false);
  const [userToAction, setUserToAction] = useState<AdminUser | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase.functions.invoke('admin-get-users');

      if (error) throw error;

      setUsers(data.users || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: 'Erro ao carregar usuários',
        description: 'Não foi possível carregar a lista de usuários.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewDetails = (user: AdminUser) => {
    setSelectedUser(user);
    setSheetOpen(true);
  };

  const handleToggleRole = (user: AdminUser) => {
    setUserToAction(user);
    setRoleDialogOpen(true);
  };

  const handleDeleteUser = (user: AdminUser) => {
    setUserToAction(user);
    setDeleteDialogOpen(true);
  };

  const handleSuspendUser = (user: AdminUser) => {
    setUserToAction(user);
    setSuspendDialogOpen(true);
  };

  const handleToggleLifetimeAccess = (user: AdminUser) => {
    setUserToAction(user);
    setLifetimeDialogOpen(true);
  };

  const handleUnsuspendUser = async (user: AdminUser) => {
    try {
      setIsSubmitting(true);

      const { error } = await supabase.functions.invoke('admin-update-user', {
        body: {
          userId: user.id,
          action: 'unsuspend',
        },
      });

      if (error) throw error;

      toast({
        title: 'Conta reativada',
        description: `A conta de ${user.email} foi reativada com sucesso.`,
      });

      fetchUsers();
      setSheetOpen(false);
    } catch (error) {
      console.error('Error unsuspending user:', error);
      toast({
        title: 'Erro ao reativar conta',
        description: 'Não foi possível reativar a conta do usuário.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmSuspendUser = async (reason: string) => {
    if (!userToAction) return;

    try {
      setIsSubmitting(true);

      const { error } = await supabase.functions.invoke('admin-update-user', {
        body: {
          userId: userToAction.id,
          action: 'suspend',
          reason,
        },
      });

      if (error) throw error;

      toast({
        title: 'Conta suspensa',
        description: `A conta de ${userToAction.email} foi suspensa.`,
      });

      fetchUsers();
      setSheetOpen(false);
    } catch (error) {
      console.error('Error suspending user:', error);
      toast({
        title: 'Erro ao suspender conta',
        description: 'Não foi possível suspender a conta do usuário.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
      setSuspendDialogOpen(false);
      setUserToAction(null);
    }
  };

  const confirmToggleRole = async () => {
    if (!userToAction) return;

    try {
      setIsSubmitting(true);
      const newRole = userToAction.role === 'admin' ? 'user' : 'admin';

      const { error } = await supabase.functions.invoke('admin-update-user', {
        body: {
          userId: userToAction.id,
          action: 'update_role',
          role: newRole,
        },
      });

      if (error) throw error;

      toast({
        title: 'Role atualizada',
        description: `${userToAction.email} agora é ${newRole === 'admin' ? 'administrador' : 'usuário comum'}.`,
      });

      fetchUsers();
      setSheetOpen(false);
    } catch (error) {
      console.error('Error updating role:', error);
      toast({
        title: 'Erro ao atualizar role',
        description: 'Não foi possível alterar a role do usuário.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
      setRoleDialogOpen(false);
      setUserToAction(null);
    }
  };

  const confirmToggleLifetimeAccess = async () => {
    if (!userToAction) return;

    try {
      setIsSubmitting(true);
      const action = userToAction.has_lifetime_access ? 'revoke_lifetime_access' : 'grant_lifetime_access';

      const { error } = await supabase.functions.invoke('admin-update-user', {
        body: {
          userId: userToAction.id,
          action,
        },
      });

      if (error) throw error;

      toast({
        title: userToAction.has_lifetime_access ? 'Acesso revogado' : 'Acesso concedido',
        description: userToAction.has_lifetime_access 
          ? `O acesso vitalício de ${userToAction.email} foi revogado.`
          : `${userToAction.email} agora tem acesso vitalício.`,
      });

      fetchUsers();
      setSheetOpen(false);
    } catch (error) {
      console.error('Error toggling lifetime access:', error);
      toast({
        title: 'Erro ao alterar acesso',
        description: 'Não foi possível alterar o acesso vitalício do usuário.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
      setLifetimeDialogOpen(false);
      setUserToAction(null);
    }
  };

  const confirmDeleteUser = async () => {
    if (!userToAction) return;

    try {
      setIsSubmitting(true);

      const { error } = await supabase.functions.invoke('admin-update-user', {
        body: {
          userId: userToAction.id,
          action: 'delete',
        },
      });

      if (error) throw error;

      toast({
        title: 'Usuário excluído',
        description: `A conta de ${userToAction.email} foi removida permanentemente.`,
      });

      fetchUsers();
      setSheetOpen(false);
    } catch (error) {
      console.error('Error deleting user:', error);
      toast({
        title: 'Erro ao excluir usuário',
        description: 'Não foi possível excluir a conta do usuário.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
      setDeleteDialogOpen(false);
      setUserToAction(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Usuários</h1>
          <p className="text-muted-foreground">
            Gerencie os usuários da plataforma
          </p>
        </div>
        <Button variant="outline" onClick={fetchUsers} disabled={isLoading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      <UserTable
        users={users}
        isLoading={isLoading}
        onViewDetails={handleViewDetails}
        onToggleRole={handleToggleRole}
        onDeleteUser={handleDeleteUser}
        onSuspendUser={handleSuspendUser}
        onUnsuspendUser={handleUnsuspendUser}
        currentUserId={currentUser?.id}
      />

      <UserDetailSheet
        user={selectedUser}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onToggleRole={handleToggleRole}
        onDeleteUser={handleDeleteUser}
        onSuspendUser={handleSuspendUser}
        onUnsuspendUser={handleUnsuspendUser}
        onToggleLifetimeAccess={handleToggleLifetimeAccess}
        currentUserId={currentUser?.id}
      />

      {/* Role change confirmation dialog */}
      <AlertDialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Alterar permissões</AlertDialogTitle>
            <AlertDialogDescription>
              {userToAction?.role === 'admin'
                ? `Tem certeza que deseja remover os privilégios de administrador de ${userToAction?.email}?`
                : `Tem certeza que deseja promover ${userToAction?.email} a administrador? Esta ação dará acesso total ao painel administrativo.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmToggleRole} disabled={isSubmitting}>
              {isSubmitting ? 'Processando...' : 'Confirmar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Lifetime access confirmation dialog */}
      <AlertDialog open={lifetimeDialogOpen} onOpenChange={setLifetimeDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {userToAction?.has_lifetime_access ? 'Revogar acesso vitalício' : 'Conceder acesso vitalício'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {userToAction?.has_lifetime_access
                ? `Tem certeza que deseja revogar o acesso vitalício de ${userToAction?.email}? O usuário precisará assinar um plano para continuar usando o app.`
                : `Tem certeza que deseja conceder acesso vitalício a ${userToAction?.email}? O usuário terá acesso completo sem precisar pagar.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmToggleLifetimeAccess} disabled={isSubmitting}>
              {isSubmitting ? 'Processando...' : 'Confirmar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete confirmation dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir usuário</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir permanentemente a conta de <strong>{userToAction?.email}</strong>?
              <br /><br />
              Esta ação é irreversível e removerá todos os dados do usuário (refeições, evolução corporal, fotos, etc.).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDeleteUser} 
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting ? 'Excluindo...' : 'Excluir permanentemente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Suspend user dialog */}
      <SuspendUserDialog
        user={userToAction}
        open={suspendDialogOpen}
        onOpenChange={setSuspendDialogOpen}
        onConfirm={confirmSuspendUser}
        isLoading={isSubmitting}
      />
    </div>
  );
}
