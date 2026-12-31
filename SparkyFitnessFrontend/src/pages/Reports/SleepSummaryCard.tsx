import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { Moon, Heart, Activity, Battery, Wind, Waves } from 'lucide-react';
import { SectionHeader } from '@/components/PageHeader';
import { cn } from '@/lib/utils';
import type { SleepEntry } from '@/types';
import {
  sleepScoreOf,
  sleepScoreSourceOf,
  sourceDisplayName,
} from '@workspace/shared';
import { usePreferences } from '@/contexts/PreferencesContext';

interface SleepSummaryCardProps {
  latestSleepEntry: SleepEntry | null;
}

const SleepSummaryCard = ({ latestSleepEntry }: SleepSummaryCardProps) => {
  const { t } = useTranslation();
  const { formatDateInUserTimezone } = usePreferences();

  if (!latestSleepEntry) {
    return null;
  }

  const formatDuration = (seconds: number | null | undefined) => {
    if (seconds === null || seconds === undefined) return '--';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  const getScoreColor = (score: number | null) => {
    if (!score) return 'text-muted-foreground';
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    return 'text-orange-500';
  };

  const getBatteryColor = (change: number | null) => {
    if (change === null) return 'text-muted-foreground';
    if (change >= 50) return 'text-green-500';
    if (change >= 30) return 'text-yellow-500';
    return 'text-orange-500';
  };

  // Whose number is the headline: the source's own score, else Sparky's.
  const scoreLabel =
    sleepScoreSourceOf(latestSleepEntry) === 'device'
      ? t('sleepSummary.sleepScoreFrom', {
          defaultValue: 'Sleep Score ({{source}})',
          source: sourceDisplayName(latestSleepEntry.source),
        })
      : t('sleepSummary.sleepScoreSparky', 'Sleep Score (Sparky)');

  const stats = [
    {
      icon: Moon,
      label: t('sleepSummary.duration', 'Duration'),
      value: formatDuration(latestSleepEntry.duration_in_seconds),
      color: 'text-blue-500',
    },
    {
      icon: Activity,
      label: scoreLabel,
      value: sleepScoreOf(latestSleepEntry)
        ? `${Math.round(sleepScoreOf(latestSleepEntry) ?? 0)}`
        : '--',
      color: getScoreColor(sleepScoreOf(latestSleepEntry)),
    },
    {
      icon: Activity,
      label: t('sleepSummary.sparkyScore', 'Sparky score'),
      // Shown only when the source reported its own (the headline) and Sparky
      // scored the night too, so the two are never confused.
      value:
        sleepScoreSourceOf(latestSleepEntry) === 'device' &&
        latestSleepEntry.sparky_sleep_score
          ? `${Math.round(latestSleepEntry.sparky_sleep_score)}`
          : '--',
      color: 'text-muted-foreground',
    },
    {
      icon: Heart,
      label: t('sleepSummary.restingHR', 'Resting HR'),
      value: latestSleepEntry.resting_heart_rate
        ? `${latestSleepEntry.resting_heart_rate} bpm`
        : '--',
      color: 'text-red-500',
    },
    {
      icon: Battery,
      label: t('sleepSummary.batteryChange', 'Battery'),
      value:
        latestSleepEntry.body_battery_change !== null
          ? `${latestSleepEntry.body_battery_change > 0 ? '+' : ''}${latestSleepEntry.body_battery_change}`
          : '--',
      color: getBatteryColor(latestSleepEntry.body_battery_change),
    },
    {
      icon: Waves,
      label: t('sleepSummary.restless', 'Restless Moments'),
      value:
        latestSleepEntry.restless_moments_count !== null
          ? `${latestSleepEntry.restless_moments_count}`
          : '--',
      color: 'text-purple-500',
    },
    {
      icon: Wind,
      label: t('sleepSummary.avgSpO2', 'Avg SpO2'),
      value: latestSleepEntry.average_spo2_value
        ? `${latestSleepEntry.average_spo2_value}%`
        : '--',
      color: 'text-green-500',
    },
    {
      icon: Activity,
      label: t('sleepSummary.avgHRV', 'Avg HRV'),
      value: latestSleepEntry.avg_overnight_hrv
        ? `${Math.round(latestSleepEntry.avg_overnight_hrv)} ms`
        : '--',
      color: 'text-cyan-500',
    },
    {
      icon: Wind,
      label: t('sleepSummary.avgResp', 'Avg Resp'),
      value: latestSleepEntry.average_respiration_value
        ? `${latestSleepEntry.average_respiration_value} brpm`
        : '--',
      color: 'text-teal-500',
    },
  ];

  // Filter out stats with '--' value if you want to hide empty ones
  const visibleStats = stats.filter((stat) => stat.value !== '--');

  const hasOddCount = visibleStats.length % 2 === 1;

  return (
    <Card className="w-full col-span-full">
      <CardContent className="p-4 sm:p-5 space-y-4">
        <SectionHeader
          icon={Moon}
          tone="violet"
          eyebrow={formatDateInUserTimezone(
            latestSleepEntry.entry_date,
            'PPPP'
          )}
          title={t('sleepSummary.lastNight', 'Last Night')}
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2.5 sm:gap-3">
          {visibleStats.map((stat, index) => (
            <div
              key={index}
              className={cn(
                'rounded-xl border border-border/60 bg-muted/20 px-3.5 py-3 flex flex-col justify-between gap-1.5',
                hasOddCount && index === 0 && 'col-span-2 sm:col-span-1'
              )}
            >
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
                <stat.icon className={`h-3.5 w-3.5 shrink-0 ${stat.color}`} />
                <span className="truncate font-medium">{stat.label}</span>
              </div>
              <p
                className={`text-xl font-bold leading-tight whitespace-nowrap tabular-nums ${stat.color}`}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default SleepSummaryCard;
