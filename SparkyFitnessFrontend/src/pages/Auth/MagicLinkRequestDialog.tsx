import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useTranslation } from 'react-i18next';
interface MagicLinkRequestDialogProps {
  onClose: () => void;
  onRequest: (email: string) => Promise<void>;
  loading: boolean;
  initialEmail?: string; // Add optional initialEmail prop
}

export const MagicLinkRequestDialog: React.FC<MagicLinkRequestDialogProps> = ({
  onClose,
  onRequest,
  loading,
  initialEmail, // Add initialEmail prop
}) => {
  const { t } = useTranslation();
  const [email, setEmail] = useState(initialEmail || ''); // Use initialEmail for default value

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log(
      'MagicLinkRequestDialog: Sending magic link request for email:',
      email
    ); // Add logging
    await onRequest(email);
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {t(
              'auth.magicLinkRequestDialog.requestMagicLink',
              'Request Magic Link'
            )}
          </DialogTitle>
          <DialogDescription>
            {t(
              'auth.magicLinkRequestDialog.enterYourEmailToReceive',
              'Enter your email to receive a magic link for login.'
            )}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="magic-link-email">
              {t('auth.magicLinkRequestDialog.email', 'Email')}
            </Label>
            <Input
              id="magic-link-email"
              type="email"
              placeholder={t(
                'auth.magicLinkRequestDialog.enterYourEmail',
                'Enter your email'
              )}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" disabled={loading}>
              {loading
                ? t('auth.magicLinkRequestDialog.sending', 'Sending...')
                : t(
                    'auth.magicLinkRequestDialog.sendMagicLink',
                    'Send Magic Link'
                  )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
