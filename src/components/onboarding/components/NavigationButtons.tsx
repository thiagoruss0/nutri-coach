import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface NavigationButtonsProps {
  step: number;
  totalSteps: number;
  canProceed: boolean;
  saving: boolean;
  onNext: () => void;
  onPrev: () => void;
  onComplete: () => void;
}

export function NavigationButtons({
  step,
  totalSteps,
  canProceed,
  saving,
  onNext,
  onPrev,
  onComplete,
}: NavigationButtonsProps) {
  return (
    <div className="flex justify-between pt-4">
      <Button
        variant="ghost"
        onClick={onPrev}
        disabled={step === 1}
        className={step === 1 ? 'invisible' : ''}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Voltar
      </Button>

      {step < totalSteps ? (
        <Button
          onClick={onNext}
          disabled={!canProceed}
        >
          Próximo
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      ) : (
        <Button
          onClick={onComplete}
          disabled={saving}
          className="gradient-primary text-white"
        >
          {saving ? 'Salvando...' : 'Começar! 🚀'}
        </Button>
      )}
    </div>
  );
}
