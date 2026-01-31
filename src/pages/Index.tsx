import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useUserConfiguration } from '@/hooks/useUserConfiguration';
import { useSubscription } from '@/hooks/useSubscription';
import Dashboard from './Dashboard';
import { OnboardingWizard } from '@/components/OnboardingWizard';
import { PaywallGuard } from '@/components/PaywallGuard';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Clock } from 'lucide-react';
import { toast } from 'sonner';

const Index = () => {
  const { user, loading: authLoading } = useAuth();
  const { config, loading: configLoading, refetch } = useUserConfiguration();
  const { subscription, checkSubscription } = useSubscription();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  // Check for checkout success
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutStatus = params.get('checkout');
    
    if (checkoutStatus === 'success') {
      toast.success('Assinatura ativada com sucesso! 🎉');
      checkSubscription();
      window.history.replaceState({}, '', window.location.pathname);
    } else if (checkoutStatus === 'canceled') {
      toast.info('Pagamento cancelado');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [checkSubscription]);

  const loading = authLoading || configLoading;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="space-y-4 w-full max-w-md px-4">
          <Skeleton className="h-8 w-48 mx-auto" />
          <Skeleton className="h-64" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Show onboarding wizard for new users (before paywall)
  if (config && !config.onboarding_completed) {
    return <OnboardingWizard onComplete={refetch} />;
  }

  return (
    <PaywallGuard>
      {/* Trial banner */}
      {subscription?.access_type === 'trial' && subscription.days_remaining <= 3 && (
        <div className="bg-primary/10 border-b border-primary/20 px-4 py-2">
          <div className="container max-w-5xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-primary" />
              <span>
                Seu trial expira em{' '}
                <strong>{subscription.days_remaining} dia{subscription.days_remaining !== 1 ? 's' : ''}</strong>
              </span>
            </div>
            <Badge 
              className="cursor-pointer hover:bg-primary/90" 
              onClick={() => navigate('/pricing')}
            >
              Assinar Agora
            </Badge>
          </div>
        </div>
      )}
      <Dashboard />
    </PaywallGuard>
  );
};

export default Index;
