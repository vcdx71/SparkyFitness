import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Activity, Plus } from 'lucide-react';
import { isInjuryOpen } from '@workspace/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { useInjuries } from '@/hooks/Injuries/useInjuries';
import InjuryDialog from './InjuryDialog';
import { injuryName } from './labels';
import SafetyNote from './SafetyNote';
import { PageHeader, SectionHeader } from '@/components/PageHeader';

const InjuriesList = () => {
  const { t } = useTranslation();
  const injuries = useInjuries();
  const [adding, setAdding] = useState(false);
  const records = injuries.data ?? [];

  const openCount = records.filter(isInjuryOpen).length;
  const recoveredCount = records.length - openCount;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('pageHeader.eyebrows.injuries', 'Recovery & Pain')}
        title={t('injuries.title', 'Injuries')}
        description={t(
          'pageHeader.subtitles.injuries',
          'Log pain check-ins and track recovery over time.'
        )}
        actions={
          <Button
            size="sm"
            className="rounded-full h-9 px-4"
            onClick={() => setAdding(true)}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            {t('injuries.add', 'Add injury')}
          </Button>
        }
      />

      {injuries.isLoading ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : injuries.isError ? (
        <Card>
          <CardContent
            role="alert"
            className="py-10 text-center text-destructive"
          >
            {t('injuries.loadFailed', 'Could not load your injuries.')}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <section className="sf-card rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
            <SectionHeader
              icon={Activity}
              tone="rose"
              eyebrow={t('pageHeader.sections.recordsEyebrow', 'Records')}
              title={t('injuries.title', 'Injuries')}
            />
            {records.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-border/70 py-10 text-center text-sm text-muted-foreground">
                {t(
                  'injuries.empty',
                  'No injuries recorded. Add one to follow how it feels over time.'
                )}
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {records.map((injury) => (
                  <li key={injury.id}>
                    <Link
                      to={`/injuries/${injury.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-4 py-3 transition-colors hover:border-primary/35 hover:bg-muted/35"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-foreground">
                          {injuryName(t, injury)}
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {t('injuries.since', 'Since {{date}}', {
                            date: injury.started_on,
                          })}
                          {injury.latest_checkin
                            ? ` · ${t('injuries.lastRating', 'Last {{pain}} of 10 on {{date}}', { pain: injury.latest_checkin.pain, date: injury.latest_checkin.entry_date })}`
                            : ''}
                        </div>
                      </div>
                      <Badge
                        variant={isInjuryOpen(injury) ? 'default' : 'secondary'}
                        className="shrink-0"
                      >
                        {isInjuryOpen(injury)
                          ? t('injuries.status.open', 'Open')
                          : t('injuries.status.recovered', 'Recovered')}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside className="space-y-4">
            <section className="sf-card rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
              <SectionHeader
                icon={Activity}
                tone="amber"
                eyebrow={t('pageHeader.sections.statusEyebrow', 'Overview')}
                title={t('pageHeader.sections.summaryTitle', 'Summary')}
              />
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
                    {t('pageHeader.sections.openCount', 'Open')}
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                    {openCount}
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
                    {t('pageHeader.sections.recoveredCount', 'Recovered')}
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {recoveredCount}
                  </p>
                </div>
              </div>
            </section>
            <SafetyNote />
          </aside>
        </div>
      )}

      {adding && (
        <InjuryDialog injury={null} onClose={() => setAdding(false)} />
      )}
    </div>
  );
};

/** Owner-only: someone acting for the person is told so instead. */
const Injuries = () => {
  const { t } = useTranslation();
  const { isActingOnBehalf } = useActiveUser();
  if (isActingOnBehalf) {
    return (
      <p className="container mx-auto max-w-3xl p-4 text-muted-foreground">
        {t(
          'injuries.ownerOnly',
          'Injuries are private to the person who logged them.'
        )}
      </p>
    );
  }
  return <InjuriesList />;
};

export default Injuries;
