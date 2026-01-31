import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useSubscription } from '@/hooks/useSubscription';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Crown, Sparkles, ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const PLANS = [
  {
    id: 'monthly',
    name: 'Mensal',
    price: 19.90,
    originalPrice: null,
    interval: 'mês',
    description: 'Perfeito para começar',
    features: [
      'Controle completo de macros',
      'Registro de refeições ilimitado',
      'Acompanhamento de peso',
      'Relatórios mensais',
      'Análise de fotos com IA',
      'Suporte por email',
    ],
    popular: false,
  },
  {
    id: 'annual',
    name: 'Anual',
    price: 191.04,
    originalPrice: 238.80,
    interval: 'ano',
    description: 'Economize 20%',
    features: [
      'Tudo do plano mensal',
      '2 meses grátis',
      'Prioridade no suporte',
      'Acesso antecipado a novidades',
    ],
    popular: true,
  },
];

export default function Pricing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { subscription, createCheckout } = useSubscription();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const handleSelectPlan = async (planId: 'monthly' | 'annual') => {
    if (!user) {
      navigate('/auth');
      return;
    }

    try {
      setLoadingPlan(planId);
      const url = await createCheckout(planId);
      
      if (url) {
        window.open(url, '_blank');
      } else {
        throw new Error('Failed to create checkout session');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      toast.error('Erro ao iniciar pagamento. Tente novamente.');
    } finally {
      setLoadingPlan(null);
    }
  };

  const isCurrentPlan = (planId: string) => {
    return subscription?.subscription_tier === planId;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container max-w-5xl py-8 px-4">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            className="mb-4"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
          
          <div className="text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
              <Sparkles className="w-4 h-4" />
              Experimente 7 dias grátis
            </div>
            
            <h1 className="text-4xl font-bold tracking-tight">
              Escolha seu plano
            </h1>
            
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Desbloqueie todo o potencial do NutriSuit e alcance seus objetivos de forma inteligente.
            </p>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {PLANS.map((plan) => (
            <Card 
              key={plan.id}
              className={`relative flex flex-col ${
                plan.popular 
                  ? 'border-primary shadow-lg shadow-primary/10' 
                  : 'border-border'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground px-4 py-1">
                    <Crown className="w-3 h-3 mr-1" />
                    Mais Popular
                  </Badge>
                </div>
              )}
              
              <CardHeader className="text-center pb-4">
                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              
              <CardContent className="flex-1 space-y-6">
                {/* Price */}
                <div className="text-center">
                  {plan.originalPrice && (
                    <p className="text-sm text-muted-foreground line-through">
                      R$ {plan.originalPrice.toFixed(2)}
                    </p>
                  )}
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-4xl font-bold">
                      R$ {plan.price.toFixed(2).replace('.', ',')}
                    </span>
                    <span className="text-muted-foreground">/{plan.interval}</span>
                  </div>
                  {plan.id === 'annual' && (
                    <p className="text-sm text-primary font-medium mt-1">
                      ≈ R$ 15,92/mês
                    </p>
                  )}
                </div>

                {/* Features */}
                <ul className="space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              
              <CardFooter>
                <Button
                  className="w-full"
                  size="lg"
                  variant={plan.popular ? 'default' : 'outline'}
                  disabled={loadingPlan !== null || isCurrentPlan(plan.id)}
                  onClick={() => handleSelectPlan(plan.id as 'monthly' | 'annual')}
                >
                  {loadingPlan === plan.id ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processando...
                    </>
                  ) : isCurrentPlan(plan.id) ? (
                    'Plano Atual'
                  ) : (
                    'Assinar Agora'
                  )}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* Trust badges */}
        <div className="mt-12 text-center space-y-4">
          <p className="text-sm text-muted-foreground">
            Pagamento seguro via Stripe • Cancele a qualquer momento
          </p>
          <div className="flex items-center justify-center gap-6 text-muted-foreground">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-500" />
              <span className="text-sm">SSL Seguro</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-500" />
              <span className="text-sm">Dados protegidos</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-500" />
              <span className="text-sm">Suporte 24/7</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
