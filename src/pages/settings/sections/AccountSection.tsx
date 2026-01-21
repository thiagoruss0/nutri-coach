import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { User, Mail, Lock, Trash2, Shield, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  EditProfileDialog,
  ChangePasswordDialog,
  ChangeEmailDialog,
  DeleteAccountDialog,
} from '@/components/account';

export function AccountSection() {
  const { user } = useAuth();
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [changeEmailOpen, setChangeEmailOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Usuário';
  const email = user?.email || '';
  const createdAt = user?.created_at ? new Date(user.created_at) : null;
  const initials = displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Conta & Segurança
          </CardTitle>
          <CardDescription>
            Gerencie suas informações pessoais e configurações de segurança
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Profile Info */}
          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16">
              <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <h3 className="font-semibold text-lg">{displayName}</h3>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Mail className="w-3 h-3" />
                {email}
              </p>
              {createdAt && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Membro desde {format(createdAt, "MMMM 'de' yyyy", { locale: ptBR })}
                </p>
              )}
            </div>
          </div>

          <Separator />

          {/* Account Actions */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">Dados da Conta</h4>
            <div className="grid gap-2 sm:grid-cols-3">
              <Button 
                variant="outline" 
                className="justify-start"
                onClick={() => setEditProfileOpen(true)}
              >
                <User className="w-4 h-4 mr-2" />
                Editar Perfil
              </Button>
              <Button 
                variant="outline" 
                className="justify-start"
                onClick={() => setChangeEmailOpen(true)}
              >
                <Mail className="w-4 h-4 mr-2" />
                Alterar Email
              </Button>
              <Button 
                variant="outline" 
                className="justify-start"
                onClick={() => setChangePasswordOpen(true)}
              >
                <Lock className="w-4 h-4 mr-2" />
                Alterar Senha
              </Button>
            </div>
          </div>

          <Separator />

          {/* Danger Zone */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-destructive">Zona de Perigo</h4>
            <p className="text-sm text-muted-foreground">
              Ações irreversíveis que afetam permanentemente sua conta.
            </p>
            <Button 
              variant="destructive" 
              className="w-full sm:w-auto"
              onClick={() => setDeleteAccountOpen(true)}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Excluir Minha Conta
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <EditProfileDialog
        open={editProfileOpen}
        onOpenChange={setEditProfileOpen}
        currentName={displayName}
      />
      <ChangePasswordDialog
        open={changePasswordOpen}
        onOpenChange={setChangePasswordOpen}
      />
      <ChangeEmailDialog
        open={changeEmailOpen}
        onOpenChange={setChangeEmailOpen}
        currentEmail={email}
      />
      <DeleteAccountDialog
        open={deleteAccountOpen}
        onOpenChange={setDeleteAccountOpen}
      />
    </>
  );
}
