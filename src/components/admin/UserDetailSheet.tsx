import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Shield, User as UserIcon, Mail, Calendar, Activity, Utensils, Trash2, Ban, CheckCircle, Crown, Infinity } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AdminUser } from './UserTable';

interface UserDetailSheetProps {
  user: AdminUser | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleRole: (user: AdminUser) => void;
  onDeleteUser: (user: AdminUser) => void;
  onSuspendUser: (user: AdminUser) => void;
  onUnsuspendUser: (user: AdminUser) => void;
  onToggleLifetimeAccess?: (user: AdminUser) => void;
  currentUserId?: string;
}

export function UserDetailSheet({ 
  user, 
  open, 
  onOpenChange,
  onToggleRole,
  onDeleteUser,
  onSuspendUser,
  onUnsuspendUser,
  onToggleLifetimeAccess,
  currentUserId
}: UserDetailSheetProps) {
  if (!user) return null;

  const isSelf = user.id === currentUserId;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              {user.role === 'admin' ? (
                <Shield className="h-5 w-5 text-primary" />
              ) : (
                <UserIcon className="h-5 w-5 text-primary" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                {user.full_name || 'Sem nome'}
                {user.suspended_at && (
                  <Badge variant="destructive" className="gap-1 text-xs">
                    <Ban className="h-3 w-3" /> Suspenso
                  </Badge>
                )}
                {user.has_lifetime_access && (
                  <Badge className="gap-1 text-xs bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                    <Infinity className="h-3 w-3" /> Vitalício
                  </Badge>
                )}
              </div>
              <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="mt-1">
                {user.role === 'admin' ? 'Administrador' : 'Usuário'}
              </Badge>
            </div>
          </SheetTitle>
          <SheetDescription>
            Detalhes completos do usuário
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-muted-foreground">Informações</h4>
            
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Email</p>
                <p className="text-sm text-muted-foreground">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Data de cadastro</p>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(user.created_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Activity className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Último acesso</p>
                <p className="text-sm text-muted-foreground">
                  {user.last_sign_in_at 
                    ? format(new Date(user.last_sign_in_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
                    : 'Nunca acessou'
                  }
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Crown className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Assinatura</p>
                <p className="text-sm text-muted-foreground">
                  {user.has_lifetime_access 
                    ? 'Acesso vitalício'
                    : user.subscription_status === 'active'
                      ? `${user.subscription_tier === 'annual' ? 'Anual' : 'Mensal'} - Ativo`
                      : user.subscription_status === 'trial'
                        ? 'Trial'
                        : 'Sem assinatura'
                  }
                </p>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <h4 className="text-sm font-medium text-muted-foreground">Estatísticas</h4>
            
            <div className="flex items-center gap-3">
              <Utensils className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Refeições registradas</p>
                <p className="text-sm text-muted-foreground">{user.meals_count} refeições</p>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">Ações</h4>
            
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => onToggleRole(user)}
              disabled={isSelf}
            >
              <Shield className="h-4 w-4 mr-2" />
              {user.role === 'admin' ? 'Remover privilégios de admin' : 'Promover a administrador'}
            </Button>

            {onToggleLifetimeAccess && (
              <Button
                variant="outline"
                className={`w-full justify-start ${user.has_lifetime_access ? '' : 'text-purple-600 hover:text-purple-700'}`}
                onClick={() => onToggleLifetimeAccess(user)}
                disabled={isSelf}
              >
                <Infinity className="h-4 w-4 mr-2" />
                {user.has_lifetime_access ? 'Revogar acesso vitalício' : 'Conceder acesso vitalício'}
              </Button>
            )}

            {user.suspended_at ? (
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => onUnsuspendUser(user)}
                disabled={isSelf}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Reativar conta
              </Button>
            ) : (
              <Button
                variant="outline"
                className="w-full justify-start text-amber-600 hover:text-amber-700"
                onClick={() => onSuspendUser(user)}
                disabled={isSelf}
              >
                <Ban className="h-4 w-4 mr-2" />
                Suspender conta
              </Button>
            )}

            <Button
              variant="destructive"
              className="w-full justify-start"
              onClick={() => onDeleteUser(user)}
              disabled={isSelf}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Excluir conta do usuário
            </Button>

            {user.suspended_at && (
              <div className="p-3 bg-destructive/10 rounded-lg text-sm">
                <p className="font-medium text-destructive">Conta suspensa</p>
                <p className="text-muted-foreground text-xs mt-1">
                  {user.suspended_reason || 'Sem motivo informado'}
                </p>
              </div>
            )}

            {isSelf && (
              <p className="text-xs text-muted-foreground text-center">
                Você não pode alterar ou excluir sua própria conta aqui
              </p>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
