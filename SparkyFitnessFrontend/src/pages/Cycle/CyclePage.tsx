import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCycleSwitch } from '@/hooks/Settings/useWebFeatures';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Info } from 'lucide-react';
import CycleToday from './CycleToday';
import PregnancyToday from './pregnancy/PregnancyToday';
import CycleOnboarding from './CycleOnboarding';
import CycleInsights from './CycleInsights';
import CareHub from './care/CareHub';
import { FeatureOffNotice } from '@/components/FeatureOffNotice';
import { cycleTabLabel } from '@/constants/webTabs';
import { ShareButton } from '@/components/share/ShareButton';
import { CycleShare } from '@/components/share/ProgressShares';
import { PageHeader } from '@/components/PageHeader';
import { PILL_TAB_RAIL_CLASS } from '@/components/pageHeaderStyles';
import { cn } from '@/lib/utils';

export default function CyclePage() {
  const { t } = useTranslation();
  const cycle = useCycleSwitch();
  const { settings } = cycle;
  const [activeTab, setActiveTab] = useState('today');

  // Cycle is the owner's own: the server keeps it from anyone acting for
  // them, so the setup wizard (which would fail to save) never shows then.
  if (cycle.state === 'actingOnBehalf') {
    return (
      <p className="p-6 text-center text-sm text-muted-foreground">
        {t(
          'cycle.ownerOnly',
          'Only the account owner can see and change this.'
        )}
      </p>
    );
  }

  if (cycle.state === 'loading') {
    return (
      <div className="space-y-4 p-4">
        <div className="h-10 w-full animate-pulse rounded-md bg-muted/40" />
        <div className="h-64 animate-pulse rounded-2xl bg-muted/40" />
        <div className="h-48 animate-pulse rounded-2xl bg-muted/40" />
      </div>
    );
  }

  // A failed load is not "never set up": finishing the wizard would
  // overwrite the settings.
  if (cycle.state === 'loadFailed') {
    return (
      <div className="flex flex-col items-center gap-3 p-6">
        <p className="text-sm text-destructive">
          {t('settings.features.loadError', 'Could not load this setting.')}
        </p>
        <Button variant="outline" size="sm" onClick={cycle.reload}>
          {t('common.retry', 'Retry')}
        </Button>
      </div>
    );
  }

  // Turned off after it was set up: offer to turn it back on as it was.
  if (settings?.onboarded_at && !cycle.on) {
    return (
      <FeatureOffNotice
        name={cycleTabLabel(t, settings)}
        onTurnOn={() => cycle.setOn(true)}
        turningOn={cycle.isPending || cycle.state !== 'ready'}
      />
    );
  }

  // Never set up (or its setup was reset): the wizard, which turns it on.
  if (!settings?.enabled || !settings?.onboarded_at) {
    return <CycleOnboarding />;
  }

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow={t('pageHeader.eyebrows.cycle', 'Health & Cycle')}
        title={
          settings.mode === 'pregnant'
            ? t('cycle.pregnancyHub', 'Pregnancy Hub')
            : t('cycle.hub', 'Cycle & Pregnancy Hub')
        }
        description={t(
          'cycle.hubSubtitle',
          'Track, understand, and sync with your body.'
        )}
        actions={
          settings.mode !== 'pregnant' ? (
            <ShareButton withLabel>
              {(close) => <CycleShare onClose={close} />}
            </ShareButton>
          ) : undefined
        }
      />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList
          className={cn(
            PILL_TAB_RAIL_CLASS,
            'grid h-auto w-full max-w-md grid-cols-3'
          )}
        >
          <TabsTrigger value="today" className="rounded-xl py-2">
            {t('cycle.tabs.log', 'Log')}
          </TabsTrigger>
          <TabsTrigger value="insights" className="rounded-xl py-2">
            {t('cycle.tabs.insights', 'Insights')}
          </TabsTrigger>
          <TabsTrigger value="care" className="rounded-xl py-2">
            {t('cycle.tabs.care', 'Care')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="mt-5 focus-visible:outline-none">
          {settings.mode === 'pregnant' ? <PregnancyToday /> : <CycleToday />}
        </TabsContent>

        <TabsContent
          value="insights"
          className="mt-5 focus-visible:outline-none"
        >
          <CycleInsights />
        </TabsContent>

        <TabsContent value="care" className="mt-5 focus-visible:outline-none">
          <CareHub mode={settings.mode} />
        </TabsContent>
      </Tabs>

      {/* Subtle Beta Footer Notice */}
      <div className="rounded-2xl border border-border/60 bg-muted/25 px-4 py-3 flex items-center gap-2.5 text-xs text-muted-foreground">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <p>
          <span className="font-semibold text-foreground/85">
            {t('cycle.beta.title', 'Initial Beta Release')}:
          </span>{' '}
          {t(
            'cycle.beta.description',
            'Please expect some rough edges. If you spot any bugs or issues, raise them on GitHub to help us improve!'
          )}
        </p>
      </div>
    </div>
  );
}
