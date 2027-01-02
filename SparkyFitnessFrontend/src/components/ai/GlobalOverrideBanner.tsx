import { Button } from '@/components/ui/button';
import { AiServiceSettingsResponse } from '@workspace/shared';
import { Globe, User, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface GlobalOverrideBannerProps {
  activeGlobalSetting: AiServiceSettingsResponse | undefined;
  hasUserOverride: boolean;
  onOverride: () => void;
  onRevert: () => void;
  loading?: boolean;
  isUserConfigAllowed: boolean;
}

export const GlobalOverrideBanner = ({
  activeGlobalSetting,
  hasUserOverride,
  onOverride,
  onRevert,
  loading = false,
  isUserConfigAllowed,
}: GlobalOverrideBannerProps) => {
  const { t } = useTranslation();

  if (!isUserConfigAllowed) {
    return (
      <div className="mt-4 p-3.5 bg-amber-500/10 rounded-xl border border-amber-500/30">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <span className="text-sm font-medium text-amber-900 dark:text-amber-200">
            {t('settings.aiService.userSettings.perUserDisabled')}
          </span>
        </div>
        <p className="text-xs text-amber-800 dark:text-amber-300 mt-2">
          {t('settings.aiService.userSettings.perUserDisabledDescription')}
        </p>
      </div>
    );
  }

  if (!activeGlobalSetting) {
    return null;
  }

  return (
    <div className="mt-4 p-3.5 bg-primary/10 rounded-xl border border-primary/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium text-foreground">
            {t('settings.aiService.userSettings.usingGlobalSetting')}{' '}
            {activeGlobalSetting.service_name}
          </span>
        </div>
        {!hasUserOverride && (
          <Button
            onClick={onOverride}
            variant="outline"
            size="sm"
            disabled={loading}
          >
            <User className="h-4 w-4 mr-2" />
            {t('settings.aiService.userSettings.overrideGlobalSettings')}
          </Button>
        )}
        {hasUserOverride && (
          <Button
            onClick={onRevert}
            variant="outline"
            size="sm"
            disabled={loading}
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            {t('settings.aiService.userSettings.useGlobalSettings')}
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground mt-2">
        {hasUserOverride
          ? t('settings.aiService.userSettings.overrideDescription')
          : t('settings.aiService.userSettings.globalDescription')}
      </p>
    </div>
  );
};
