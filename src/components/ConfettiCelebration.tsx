import { useEffect } from 'react';
import { useConfetti } from '@/hooks/useConfetti';

interface ConfettiCelebrationProps {
  trigger: boolean;
  type?: 'default' | 'epic' | 'stars';
  storageKey?: string;
}

export function ConfettiCelebration({ 
  trigger, 
  type = 'epic',
  storageKey = 'goal_celebration'
}: ConfettiCelebrationProps) {
  const { celebrate, celebrateEpic, starBurst } = useConfetti();

  useEffect(() => {
    // Chave única para esta celebração
    const celebrationKey = `confetti_${storageKey}_${type}`;
    const alreadyCelebrated = sessionStorage.getItem(celebrationKey);

    // Só dispara se trigger for true e ainda não tiver celebrado nesta sessão
    if (trigger && !alreadyCelebrated) {
      sessionStorage.setItem(celebrationKey, 'true');
      
      // Pequeno delay para garantir que a UI carregou
      const timer = setTimeout(() => {
        if (type === 'epic') {
          celebrateEpic();
        } else if (type === 'stars') {
          starBurst();
        } else {
          celebrate();
        }
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [trigger, type, storageKey, celebrate, celebrateEpic, starBurst]);

  // Componente invisível - só dispara o efeito
  return null;
}
