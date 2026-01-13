import { useEffect, useState } from 'react';
import { useConfetti } from '@/hooks/useConfetti';
import { useTimeout } from '@/hooks/useTimeout';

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
  const [shouldCelebrate, setShouldCelebrate] = useState(false);

  // Check if we should celebrate (only once per session)
  useEffect(() => {
    const celebrationKey = `confetti_${storageKey}_${type}`;
    const alreadyCelebrated = sessionStorage.getItem(celebrationKey);

    if (trigger && !alreadyCelebrated) {
      sessionStorage.setItem(celebrationKey, 'true');
      setShouldCelebrate(true);
    }
  }, [trigger, type, storageKey]);

  // Trigger celebration after small delay for UI to load
  useTimeout(() => {
    if (type === 'epic') {
      celebrateEpic();
    } else if (type === 'stars') {
      starBurst();
    } else {
      celebrate();
    }
    setShouldCelebrate(false);
  }, shouldCelebrate ? 500 : null);

  // Componente invisível - só dispara o efeito
  return null;
}
