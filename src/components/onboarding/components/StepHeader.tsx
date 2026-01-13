import { LucideIcon } from 'lucide-react';

interface StepHeaderProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function StepHeader({ icon: Icon, title, description }: StepHeaderProps) {
  return (
    <div className="text-center space-y-2">
      <div className="w-16 h-16 rounded-full gradient-primary mx-auto flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-white" />
      </div>
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
