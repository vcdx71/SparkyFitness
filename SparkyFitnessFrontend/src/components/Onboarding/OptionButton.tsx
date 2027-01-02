import { Check } from 'lucide-react';

interface OptionButtonProps {
  label: string;
  subLabel?: string;
  isSelected: boolean;
  onClick: () => void;
}

export const OptionButton = ({
  label,
  subLabel,
  isSelected,
  onClick,
}: OptionButtonProps) => (
  <button
    onClick={onClick}
    className={`
      w-full text-left p-5 my-3 rounded-2xl border-2 transition-all duration-200
      flex flex-col justify-center bg-card
      ${
        isSelected
          ? 'border-primary ring-1 ring-primary/20'
          : 'border-border/80 hover:border-primary/50 hover:shadow-sm'
      }
    `}
  >
    <div className="flex justify-between items-center w-full">
      <span className="font-semibold text-lg text-foreground">{label}</span>
      {isSelected && (
        <div className="bg-primary rounded-full p-1">
          <Check className="h-4 w-4 text-primary-foreground" />
        </div>
      )}
    </div>
    {subLabel && (
      <span className="text-muted-foreground text-sm mt-1">{subLabel}</span>
    )}
  </button>
);
