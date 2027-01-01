import type React from 'react';
import { useTranslation } from 'react-i18next';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AddCompItem {
  value: string;
  label: string;
  icon: LucideIcon;
  fullWidth?: boolean;
}

interface AddCompProps {
  isVisible: boolean;
  onClose: () => void;
  items: AddCompItem[];
  onNavigate: (value: string) => void;
  title?: string;
}

const AddComp: React.FC<AddCompProps> = ({
  isVisible,
  onClose,
  items,
  onNavigate,
  title,
}) => {
  const { t } = useTranslation();

  if (!isVisible) {
    return null;
  }

  const handleItemClick = (value: string) => {
    onNavigate(value);
    onClose();
  };

  //full width support
  const regularItems = items.filter((item) => !item.fullWidth);
  const fullWidthItems = items.filter((item) => item.fullWidth);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-t-3xl max-h-[75vh] sm:max-h-[500px] overflow-y-auto shadow-2xl border-t border-border/80 bg-card pointer-events-auto px-5 pt-2.5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pb-2">
          <span
            className="h-1 w-10 rounded-full bg-border"
            aria-hidden="true"
          />
        </div>
        <button
          onClick={onClose}
          className="absolute top-4 right-4 grid h-8 w-8 place-items-center rounded-full bg-muted/70 text-muted-foreground hover:text-foreground transition-colors"
          aria-label={t('common.close', 'Close')}
        >
          &times;
        </button>

        <h2 className="text-lg font-bold tracking-tight text-foreground mb-4 text-center">
          {title || t('addComp.addNew', 'Add New')}
        </h2>

        {/* Regular grid items */}
        {regularItems.length > 0 && (
          <div className="grid grid-cols-2 gap-3 mt-2">
            {regularItems.map((item) => (
              <Button
                key={item.value}
                variant="outline"
                className="flex flex-col items-center justify-center h-22 rounded-2xl border-border/80 bg-muted/35 text-center text-card-foreground hover:bg-primary hover:text-primary-foreground transition-all duration-200"
                onClick={() => handleItemClick(item.value)}
              >
                <item.icon className="h-5 w-5 mb-1.5" />
                <span className="text-sm font-semibold">{item.label}</span>
              </Button>
            ))}
          </div>
        )}

        {/* Full-width items */}
        {fullWidthItems.length > 0 && (
          <div className="flex flex-col gap-3 mt-3">
            {fullWidthItems.map((item) => (
              <Button
                key={item.value}
                variant="outline"
                className="flex items-center justify-center h-14 w-full rounded-2xl border-border/80 bg-muted/35 text-center text-card-foreground hover:bg-primary hover:text-primary-foreground transition-all duration-200"
                onClick={() => handleItemClick(item.value)}
              >
                <item.icon className="h-5 w-5 mr-2" />
                <span className="text-sm font-semibold">{item.label}</span>
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AddComp;
