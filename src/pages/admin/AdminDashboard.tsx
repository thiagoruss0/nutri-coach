import { useEffect, useState } from 'react';
import { MetricCard } from '@/components/admin';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Utensils, Apple, TrendingUp, Activity, Calendar } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface SystemMetrics {
  totalUsers: number;
  activeUsers7d: number;
  totalMeals: number;
  mealsToday: number;
  customFoods: number;
  newUsersThisMonth: number;
}

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      setIsLoading(true);

      const { data, error } = await supabase.functions.invoke('admin-get-metrics');

      if (error) throw error;

      setMetrics(data);
    } catch (error) {
      console.error('Error fetching metrics:', error);
      toast({
        title: 'Erro ao carregar métricas',
        description: 'Não foi possível carregar as métricas do sistema.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Visão geral do sistema NutriSuit
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-muted rounded w-24"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded w-16"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : metrics ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <MetricCard
              title="Total de Usuários"
              value={metrics.totalUsers}
              description="cadastrados na plataforma"
              icon={Users}
            />
            <MetricCard
              title="Usuários Ativos (7d)"
              value={metrics.activeUsers7d}
              description="acessaram nos últimos 7 dias"
              icon={Activity}
            />
            <MetricCard
              title="Novos este mês"
              value={metrics.newUsersThisMonth}
              description="usuários cadastrados"
              icon={TrendingUp}
            />
            <MetricCard
              title="Refeições Registradas"
              value={metrics.totalMeals.toLocaleString('pt-BR')}
              description="no total"
              icon={Utensils}
            />
            <MetricCard
              title="Refeições Hoje"
              value={metrics.mealsToday}
              description="registradas"
              icon={Calendar}
            />
            <MetricCard
              title="Alimentos Customizados"
              value={metrics.customFoods}
              description="criados por usuários"
              icon={Apple}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Atividade Recente</CardTitle>
                <CardDescription>
                  Resumo da atividade dos usuários
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Taxa de retenção (7d)</span>
                    <span className="font-medium">
                      {metrics.totalUsers > 0 
                        ? ((metrics.activeUsers7d / metrics.totalUsers) * 100).toFixed(1)
                        : 0}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Média refeições/usuário</span>
                    <span className="font-medium">
                      {metrics.totalUsers > 0 
                        ? (metrics.totalMeals / metrics.totalUsers).toFixed(1)
                        : 0}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Status do Sistema</CardTitle>
                <CardDescription>
                  Saúde geral da plataforma
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Database</span>
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-500"></span>
                      <span className="text-sm font-medium text-green-600">Operacional</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Edge Functions</span>
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-500"></span>
                      <span className="text-sm font-medium text-green-600">Operacional</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Storage</span>
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-500"></span>
                      <span className="text-sm font-medium text-green-600">Operacional</span>
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Não foi possível carregar as métricas
          </CardContent>
        </Card>
      )}
    </div>
  );
}
