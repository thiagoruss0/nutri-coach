import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSubscription } from '@/hooks/useSubscription';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  CreditCard, 
  Crown, 
  Clock, 
  CheckCircle2, 
  ExternalLink,
  Infinity,
  Loader2,
  Calendar
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

export function SubscriptionSection() {
  const navigate = useNavigate();
  const { subscription, isLoading, openCustomerPortal, checkSubscription } = useSubscription();
  const [portalLoading, setPortalLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleManageSubscription = async () => {
    try {
      setPortalLoading(true);
      const url = await openCustomerPortal();
      if (url) {
        window.open(url, '_blank');
      }
    } catch (error) {
      console.error('Portal error:', error);
      toast.error('Erro ao abrir portal de assinatura');
    } finally {
      setPortalLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await checkSubscription();
    setRefreshing(false);
    toast.success('Status atualizado');
  };

  const getStatusBadge = () => {
    if (!subscription) return null;

    switch (subscription.access_type) {
      case 'lifetime':
        return (
          <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
            <Infinity className="w-3 h-3 mr-1" />
            Acesso Vitalício
          </Badge>
        );
      case 'subscription':
        return (
          <Badge className="bg-green-500 text-white">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Ativo
          </Badge>
        );
      case 'trial':
        return (
          <Badge variant="secondary">
            <Clock className="w-3 h-3 mr-1" />
            Trial ({subscription.days_remaining} dias restantes)
          </Badge>
        );
      case 'expired':
        return (
          <Badge variant="destructive">
            Expirado
          </Badge>
        );
      default:
        return null;
    }
  };

  const getPlanName = () => {
    if (!subscription) return 'Não foi possível verificar';
    if (subscription?.access_type === 'lifetime') return 'Acesso Vitalício';
    if (subscription?.subscription_tier === 'annual') return 'Plano Anual';
    if (subscription?.subscription_tier === 'monthly') return 'Plano Mensal';
    if (subscription?.access_type === 'trial') return 'Período de Teste';
    return 'Sem Plano';
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            Assinatura
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-primary" />
          Assinatura
        </CardTitle>
        <CardDescription>
          Gerencie seu plano e método de pagamento
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Plan */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Plano atual</p>
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-primary" />
              <span className="font-semibold text-lg">{getPlanName()}</span>
            </div>
          </div>
          {getStatusBadge()}
        </div>

        {/* Subscription details */}
        {subscription?.access_type === 'subscription' && subscription.subscription_end && (
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">Próxima cobrança:</span>
              <span className="font-medium">
                {format(new Date(subscription.subscription_end), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Sua assinatura será renovada automaticamente
            </p>
          </div>
        )}

        {/* Trial info */}
        {subscription?.access_type === 'trial' && subscription.trial_ends_at && (
          <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-primary" />
              <span className="text-muted-foreground">Trial termina em:</span>
              <span className="font-medium text-primary">
                {format(new Date(subscription.trial_ends_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Assine antes do término para não perder acesso
            </p>
          </div>
        )}

        {/* Lifetime info */}
        {subscription?.access_type === 'lifetime' && (
          <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <Infinity className="w-5 h-5 text-purple-500" />
              <div>
                <p className="font-medium">Você tem acesso vitalício!</p>
                <p className="text-sm text-muted-foreground">
                  Seu acesso foi concedido por convite e nunca expira.
                </p>
              </div>
            </div>
          </div>
        )}

        <Separator />

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          {subscription?.access_type === 'subscription' && (
            <Button 
              variant="outline" 
              onClick={handleManageSubscription}
              disabled={portalLoading}
            >
              {portalLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <ExternalLink className="w-4 h-4 mr-2" />
              )}
              Gerenciar Assinatura
            </Button>
          )}

          {(subscription?.access_type === 'trial' || subscription?.access_type === 'expired') && (
            <Button onClick={() => navigate('/pricing')}>
              <Crown className="w-4 h-4 mr-2" />
              Ver Planos
            </Button>
          )}

          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              'Atualizar Status'
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
