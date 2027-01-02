import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Sparkles,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Lock,
  Scale,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DemoDisclaimerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  loading: boolean;
}

export const DemoDisclaimerDialog: React.FC<DemoDisclaimerDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  loading,
}) => {
  const { t } = useTranslation();
  const [hasAgreed, setHasAgreed] = useState(false);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg max-h-[88vh] flex flex-col overflow-hidden p-0 gap-0">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-4 border-b border-border/60 space-y-1.5 text-left">
          <div className="flex items-center space-x-2 text-primary">
            <Sparkles className="h-4 w-4" />
            <span className="text-[11px] font-bold uppercase tracking-[0.12em]">
              {t('auth.demoSandbox', 'Public Demo Sandbox')}
            </span>
          </div>
          <DialogTitle className="text-xl font-bold tracking-tight">
            {t('auth.demoWelcomeTitle', 'Welcome to SparkyFitness Demo')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'auth.demoWelcomeSubtitle',
              'Please review and acknowledge the demo terms before entering.'
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 text-sm text-muted-foreground">
          <div className="flex items-start space-x-3 p-3 rounded-xl bg-muted/40 border border-border/60">
            <Scale className="h-5 w-5 text-indigo-500 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-foreground">
                  {t('auth.demoLicenseTitle', 'License & Terms')}
                </p>
                <a
                  href="https://github.com/CodeWithCJ/SparkyFitness/blob/main/LICENSE"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
                >
                  {t('auth.viewLicense', 'View License')}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <p className="text-xs mt-0.5">
                {t(
                  'auth.demoLicenseDesc',
                  'By using this demo, you agree to the project license.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 rounded-xl bg-muted/40 border border-border/60">
            <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-foreground">
                {t(
                  'auth.demoTermsTitle',
                  'Acceptable Use & Anti-Misuse Policy'
                )}
              </p>
              <p className="text-xs">
                {t(
                  'auth.demoTermsDesc',
                  'This sandbox is strictly for software evaluation. Security probing, automated scraping/bots, DDoS, vulnerability exploitation, and malicious activity are strictly prohibited.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 rounded-xl bg-muted/40 border border-border/60">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-foreground">
                {t('auth.demoPrivacyTitle', 'Public Sandbox Notice')}
              </p>
              <p className="text-xs">
                {t(
                  'auth.demoPrivacyDesc',
                  'This is a shared public demonstration instance. Do NOT enter real medical records, passwords, or confidential personal data.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 rounded-xl bg-muted/40 border border-border/60">
            <RefreshCw className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-foreground">
                {t('auth.demoResetTitle', 'Daily Auto-Reset (00:00 UTC)')}
              </p>
              <p className="text-xs">
                {t(
                  'auth.demoResetDesc',
                  'All food diary entries, workouts, and measurements automatically reset every 24 hours to keep the sample dataset fresh.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3 p-3 rounded-xl bg-muted/40 border border-border/60">
            <Lock className="h-5 w-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-foreground">
                {t('auth.demoLockedTitle', 'Protected Settings')}
              </p>
              <p className="text-xs">
                {t(
                  'auth.demoLockedDesc',
                  'Credential modifications, MFA / passkey setups, and external device OAuth integrations are disabled on the shared demo account for stability.'
                )}
              </p>
            </div>
          </div>

          <label className="flex items-center space-x-2.5 pt-2 cursor-pointer select-none">
            <input
              type="checkbox"
              id="demo-terms-checkbox"
              checked={hasAgreed}
              onChange={(e) => setHasAgreed(e.target.checked)}
              className="h-4 w-4 rounded border-input accent-primary focus:ring-primary"
            />
            <span className="text-xs font-medium text-foreground">
              {t(
                'auth.demoAgreeCheckbox',
                'I accept the License terms and agree not to misuse this evaluation sandbox.'
              )}
            </span>
          </label>
        </div>

        <DialogFooter className="shrink-0 gap-2 sm:gap-0 px-6 py-4 border-t border-border/60 bg-card/95">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={!hasAgreed || loading}
            className="gap-2 font-medium"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('auth.enteringDemo', 'Entering Demo...')}
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {t('auth.agreeAndEnter', 'I Agree & Enter Demo')}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
