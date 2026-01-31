import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Search, MoreHorizontal, Check, Trash2, RefreshCw, Apple } from 'lucide-react';

interface CustomFood {
  id: string;
  name: string;
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  serving_size: number;
  serving_unit: string;
  user_id: string;
  user_email?: string;
  created_at: string;
}

export default function AdminFoods() {
  const { toast } = useToast();
  const [foods, setFoods] = useState<CustomFood[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedFood, setSelectedFood] = useState<CustomFood | null>(null);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchFoods();
  }, []);

  const fetchFoods = async () => {
    try {
      setIsLoading(true);
      
      // Fetch custom foods (user_id IS NOT NULL)
      const { data, error } = await supabase
        .from('foods')
        .select('*')
        .not('user_id', 'is', null)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setFoods(data || []);
    } catch (error) {
      console.error('Error fetching foods:', error);
      toast({
        title: 'Erro ao carregar alimentos',
        description: 'Não foi possível carregar os alimentos customizados.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = (food: CustomFood) => {
    setSelectedFood(food);
    setApproveDialogOpen(true);
  };

  const handleDelete = (food: CustomFood) => {
    setSelectedFood(food);
    setDeleteDialogOpen(true);
  };

  const confirmApprove = async () => {
    if (!selectedFood) return;

    try {
      setIsSubmitting(true);

      // Set user_id to null to make it a global food
      const { error } = await supabase
        .from('foods')
        .update({ user_id: null, source: 'APPROVED' })
        .eq('id', selectedFood.id);

      if (error) throw error;

      toast({
        title: 'Alimento aprovado',
        description: `"${selectedFood.name}" foi adicionado à base global.`,
      });

      fetchFoods();
    } catch (error) {
      console.error('Error approving food:', error);
      toast({
        title: 'Erro ao aprovar',
        description: 'Não foi possível aprovar o alimento.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
      setApproveDialogOpen(false);
      setSelectedFood(null);
    }
  };

  const confirmDelete = async () => {
    if (!selectedFood) return;

    try {
      setIsSubmitting(true);

      const { error } = await supabase
        .from('foods')
        .delete()
        .eq('id', selectedFood.id);

      if (error) throw error;

      toast({
        title: 'Alimento removido',
        description: `"${selectedFood.name}" foi removido da base.`,
      });

      fetchFoods();
    } catch (error) {
      console.error('Error deleting food:', error);
      toast({
        title: 'Erro ao remover',
        description: 'Não foi possível remover o alimento.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
      setDeleteDialogOpen(false);
      setSelectedFood(null);
    }
  };

  const filteredFoods = foods.filter(food =>
    food.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Alimentos</h1>
          <p className="text-muted-foreground">
            Moderação de alimentos customizados pelos usuários
          </p>
        </div>
        <Button variant="outline" onClick={fetchFoods} disabled={isLoading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Apple className="h-5 w-5" />
            Alimentos Customizados
          </CardTitle>
          <CardDescription>
            Alimentos criados por usuários aguardando aprovação para a base global
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar alimento..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Badge variant="secondary">
                {filteredFoods.length} alimento(s)
              </Badge>
            </div>

            {isLoading ? (
              <div className="py-8 text-center text-muted-foreground">
                Carregando alimentos...
              </div>
            ) : filteredFoods.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                Nenhum alimento customizado encontrado
              </div>
            ) : (
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead className="text-right">Calorias</TableHead>
                      <TableHead className="text-right">Proteína</TableHead>
                      <TableHead className="text-right">Carbs</TableHead>
                      <TableHead className="text-right">Gordura</TableHead>
                      <TableHead className="text-right">Porção</TableHead>
                      <TableHead className="w-[70px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredFoods.map((food) => (
                      <TableRow key={food.id}>
                        <TableCell className="font-medium">{food.name}</TableCell>
                        <TableCell className="text-right">{food.calories}</TableCell>
                        <TableCell className="text-right">{food.protein_grams}g</TableCell>
                        <TableCell className="text-right">{food.carbs_grams}g</TableCell>
                        <TableCell className="text-right">{food.fat_grams}g</TableCell>
                        <TableCell className="text-right">
                          {food.serving_size}{food.serving_unit || 'g'}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleApprove(food)}>
                                <Check className="h-4 w-4 mr-2" />
                                Aprovar para base global
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => handleDelete(food)}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Remover
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Approve dialog */}
      <AlertDialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Aprovar alimento</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja aprovar "{selectedFood?.name}" para a base global?
              Este alimento ficará disponível para todos os usuários da plataforma.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmApprove} disabled={isSubmitting}>
              {isSubmitting ? 'Aprovando...' : 'Aprovar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover alimento</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover "{selectedFood?.name}"?
              Esta ação é irreversível.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete} 
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting ? 'Removendo...' : 'Remover'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
