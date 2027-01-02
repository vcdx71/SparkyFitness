import type React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

import { useTranslation } from 'react-i18next';
interface ConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title: string;
  description: React.ReactNode;
  warning?: React.ReactNode;
  variant?: 'default' | 'destructive';
  confirmLabel?: string;
  confirmDisabled?: boolean;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  open,
  onOpenChange,
  onConfirm,
  title,
  description,
  warning,
  variant = 'default',
  confirmLabel,
  confirmDisabled,
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  const { t } = useTranslation();
  const isDestructive = variant === 'destructive';
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="space-y-3">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
                isDestructive
                  ? 'bg-destructive/12 text-destructive'
                  : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
              )}
            >
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1.5 text-left">
              <DialogTitle className="text-base font-bold leading-snug tracking-tight">
                {title}
              </DialogTitle>
              <DialogDescription asChild>
                <div className="text-sm text-muted-foreground leading-relaxed">
                  {description}
                </div>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {!!warning && (
          <Alert variant="destructive" className="rounded-xl">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>
              {t('ui.confirmationDialog.warning', 'Warning')}
            </AlertTitle>
            <AlertDescription>{warning}</AlertDescription>
          </Alert>
        )}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.cancel', 'Cancel')}
          </Button>
          {secondaryActionLabel && onSecondaryAction && (
            <Button variant="secondary" onClick={onSecondaryAction}>
              {secondaryActionLabel}
            </Button>
          )}
          <Button
            variant={isDestructive ? 'destructive' : 'default'}
            onClick={onConfirm}
            disabled={confirmDisabled}
          >
            {confirmLabel || t('common.confirm', 'Confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmationDialog;
