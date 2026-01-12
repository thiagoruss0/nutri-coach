import confetti from 'canvas-confetti';
import { useCallback } from 'react';

export function useConfetti() {
  // Celebração padrão - explosão central
  const celebrate = useCallback(() => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  }, []);

  // Celebração épica - fogos dos dois lados
  const celebrateEpic = useCallback(() => {
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      // Confetti da esquerda
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#22c55e', '#16a34a', '#4ade80'] // Verde (sucesso)
      });
      
      // Confetti da direita
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#eab308', '#facc15', '#fde047'] // Dourado (vitória)
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    frame();
  }, []);

  // Chuva de estrelas douradas
  const starBurst = useCallback(() => {
    confetti({
      particleCount: 150,
      spread: 180,
      origin: { y: 0.3 },
      shapes: ['star'],
      colors: ['#ffd700', '#ffec8b', '#ffa500']
    });
  }, []);

  return { celebrate, celebrateEpic, starBurst };
}
