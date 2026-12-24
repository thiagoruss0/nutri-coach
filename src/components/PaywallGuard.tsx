import { ReactNode, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useSubscription } from '@/hooks/useSubscription';
import { useAdmin } from '@/hooks/useAdmin';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Crown, AlertTriangle, Loader2 } from 'lucide-react';

interface PaywallGuardProps {
  children: ReactNode;
}

export function PaywallGuard({ children }: PaywallGuardProps) {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { subscription, error: subError, checkSubscription } = useSubscription();
  const { isAdmin, isLoading: adminLoading, error: adminError, refetch: refetchAdmin } = useAdmin();
  const hasAccess = subscription?.has_access || isAdmin;

  // A failed admin check would lock an admin out, so keep retrying (the subscription hook polls on its own)
  useEffect(() => {
    if (!adminError || hasAccess) return;
    const timer = setTimeout(refetchAdmin, 5000);
    return () => clearTimeout(timer);
  }, [adminError, hasAccess, refetchAdmin]);

  const loadingScreen = (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
        <p className="text-muted-foreground">Carregando...</p>
      </div>
    </div>
  );

  if (authLoading) {
    return loadingScreen;
  }

  // Not logged in - redirect to auth
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <CardTitle>Acesso Restrito</CardTitle>
            <CardDescription>
              Faça login para continuar usando o NutriSuit
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button className="w-full" onClick={() => navigate('/auth')}>
              Fazer Login
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Suspended account
  if (subscription?.access_type === 'suspended') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full border-destructive">
          <CardHeader className="text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle>Conta Suspensa</CardTitle>
            <CardDescription>
              Sua conta foi suspensa. Entre em contato com o suporte para mais informações.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button variant="outline" className="w-full" onClick={() => navigate('/auth')}>
              Voltar ao Login
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Has access or is admin - show content
  if (hasAccess) {
    return <>{children}</>;
  }

  // Only wait when nothing has granted access yet; background re-checks keep the current screen
  if (adminLoading || (!subscription && !subError)) {
    return loadingScreen;
  }

  // Could not verify access - offer a retry instead of the paywall
  if (adminError || !subscription) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <CardTitle>Não foi possível verificar seu acesso</CardTitle>
            <CardDescription>
              Confira sua conexão e tente novamente.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button
              className="w-full"
              onClick={() => {
                checkSubscription();
                refetchAdmin();
              }}
            >
              Tentar novamente
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Trial expired or no subscription - show paywall
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <Card className="max-w-lg w-full">
        <CardHeader className="text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Clock className="w-8 h-8 text-primary" />
          </div>
          <Badge variant="secondary" className="mb-4 mx-auto">
            Período de teste encerrado
          </Badge>
          <CardTitle className="text-2xl">Seu trial expirou</CardTitle>
          <CardDescription className="text-base">
            Continue sua jornada fitness com acesso completo ao NutriSuit.
            Escolha um plano e desbloqueie todas as funcionalidades.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <h4 className="font-medium flex items-center gap-2">
              <Crown className="w-4 h-4 text-primary" />
              O que você terá acesso:
            </h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>✓ Controle completo de macros e calorias</li>
              <li>✓ Registro ilimitado de refeições</li>
              <li>✓ Acompanhamento de peso e evolução</li>
              <li>✓ Relatórios mensais detalhados</li>
              <li>✓ Análise de fotos com inteligência artificial</li>
            </ul>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3">
          <Button
            className="w-full"
            size="lg"
            onClick={() => navigate('/pricing')}
          >
            <Crown className="w-4 h-4 mr-2" />
            Ver Planos a partir de R$ 19,90/mês
          </Button>
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => navigate('/auth')}
          >
            Sair da conta
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
