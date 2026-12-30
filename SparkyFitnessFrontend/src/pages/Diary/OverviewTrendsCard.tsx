import { useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from 'recharts';
import { Coffee, Footprints, Heart, Moon, Scale, Timer } from 'lucide-react';
import {
  addDays,
  computeDailyWeightTrend,
  todayInZone,
} from '@workspace/shared';
import { useAuth } from '@/hooks/useAuth';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useSleepEntriesQuery } from '@/hooks/CheckIn/useSleep';
import { useRecentStandardMeasurements } from '@/hooks/CheckIn/useCheckIn';
import {
  useDailySteps,
  useMostRecentWeightQuery,
} from '@/hooks/Diary/useDailyProgress';
import { useProfileQuery } from '@/hooks/Settings/useProfile';
import {
  useCurrentFast,
  useFastingHistory,
  useFastingPreferences,
} from '@/hooks/Fasting/useFasting';
import { useNowTicker } from '@/hooks/useNowTicker';
import { formatWeight } from '@/utils/numberFormatting';
import { cn } from '@/lib/utils';

interface OverviewTrendsCardProps {
  selectedDate: string;
  stepsGoal?: number | null;
  caffeineMg?: number | null;
  isActingOnBehalf: boolean;
  showFasting: boolean;
}

const SPARK_DAYS = 14;
const SLEEP_GOAL_HOURS = 8;
const DEFAULT_STEPS_GOAL = 10000;

function formatHoursMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function buildDayAxis(endDate: string, count: number): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    days.push(addDays(endDate, -i));
  }
  return days;
}

const WeightTrendTile = ({
  selectedDate,
  onOpen,
}: {
  selectedDate: string;
  onOpen: () => void;
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const {
    weightUnit,
    convertWeight,
    weightTrendSmoothing,
    weightTrendEmaAlpha,
  } = usePreferences();
  const gradId = useId();
  const startDate = addDays(selectedDate, -29);
  const { data: rows } = useRecentStandardMeasurements(startDate, selectedDate);
  const { data: mostRecent } = useMostRecentWeightQuery(true);
  const { data: profile } = useProfileQuery(user?.id);

  const unit = weightUnit === 'st_lbs' ? 'lbs' : weightUnit;

  const { latestKg, series, delta14, targetDisplay } = useMemo(() => {
    const showVal = (kg: number) => convertWeight(kg, 'kg', unit);
    const samples = (rows ?? []).flatMap((r) =>
      r.weight ? [{ date: r.entry_date, weight: Number(r.weight) }] : []
    );
    const daily = computeDailyWeightTrend(samples, {
      method: weightTrendSmoothing,
      alpha: weightTrendEmaAlpha,
    });
    const last14 = daily.slice(-SPARK_DAYS);
    const latestSample = samples.length
      ? samples.reduce((a, b) => (a.date >= b.date ? a : b))
      : null;
    const latest =
      latestSample?.weight ??
      (mostRecent?.weight != null ? Number(mostRecent.weight) : null);

    let d14: number | null = null;
    const firstPoint = last14[0];
    const lastPoint = last14[last14.length - 1];
    if (firstPoint && lastPoint && last14.length >= 2) {
      d14 = showVal(lastPoint.trend) - showVal(firstPoint.trend);
    }

    const targetKg = profile?.target_weight
      ? Number(profile.target_weight)
      : null;
    const targetStr =
      targetKg != null
        ? weightUnit === 'st_lbs'
          ? formatWeight(targetKg, weightUnit)
          : `${showVal(targetKg).toFixed(0)} ${unit}`
        : null;

    return {
      latestKg: latest,
      series: last14.map((p) => ({
        date: p.date,
        value: Number(showVal(p.trend).toFixed(1)),
      })),
      delta14: d14,
      targetDisplay: targetStr,
    };
  }, [
    rows,
    mostRecent,
    profile,
    convertWeight,
    unit,
    weightUnit,
    weightTrendSmoothing,
    weightTrendEmaAlpha,
  ]);

  const headline =
    latestKg == null
      ? '—'
      : weightUnit === 'st_lbs'
        ? formatWeight(latestKg, weightUnit)
        : `${convertWeight(latestKg, 'kg', unit).toFixed(1)} ${unit}`;

  const deltaText =
    delta14 != null
      ? `${delta14 > 0 ? '+' : ''}${delta14.toFixed(1)} ${unit} ${t('diary.overview.in14Days', 'in 14 days')}`
      : t('diary.overview.noWeightTrend', 'Log weight to see trend');

  return (
    <button
      type="button"
      onClick={onOpen}
      className="sf-card group flex flex-col rounded-2xl border border-border/80 bg-card p-4 text-left shadow-xs transition-all hover:border-primary/40"
    >
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-400">
          <Scale className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
            {t('diary.weight.title', 'Weight')}
          </p>
          <p className="truncate text-xl font-bold leading-tight tabular-nums text-foreground">
            {headline}
          </p>
        </div>
      </div>

      <div className="mt-3 h-14 w-full" aria-hidden="true">
        {series.length >= 2 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={series}
              margin={{ top: 4, right: 2, left: 2, bottom: 2 }}
            >
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d95d39" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#d95d39" stopOpacity={0} />
                </linearGradient>
              </defs>
              <YAxis hide domain={['dataMin - 0.5', 'dataMax + 0.5']} />
              <Tooltip
                formatter={(val) => [`${val} ${unit}`, '']}
                labelFormatter={(label) => String(label)}
                contentStyle={{
                  fontSize: '11px',
                  padding: '4px 8px',
                  borderRadius: '8px',
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#d95d39"
                strokeWidth={2}
                fill={`url(#${gradId})`}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center text-xs text-muted-foreground">
            {t('diary.overview.needsMoreEntries', 'Not enough history yet')}
          </div>
        )}
      </div>

      <p className="mt-2 truncate text-xs text-muted-foreground">
        {deltaText}
        {targetDisplay
          ? ` · ${t('diary.overview.targetShort', 'target {{target}}', { target: targetDisplay })}`
          : ''}
      </p>
    </button>
  );
};

const FastingTrendTile = ({
  caffeineMg,
  restingHr,
  onOpen,
}: {
  caffeineMg?: number | null;
  restingHr?: number | null;
  onOpen: () => void;
}) => {
  const { t } = useTranslation();
  const nowMs = useNowTicker(60_000);
  const { data: currentFast } = useCurrentFast();
  const { data: history } = useFastingHistory(1, 0);
  const { data: prefs } = useFastingPreferences();

  const targetHours = prefs?.target_fasting_hours ?? 16;
  const targetMinutes = targetHours * 60;

  const activeFast =
    currentFast && currentFast.status === 'ACTIVE' ? currentFast : null;
  const latestCompleted = history?.[0] ?? null;

  const elapsedMinutes = useMemo(() => {
    if (activeFast?.start_time) {
      const startMs = Date.parse(activeFast.start_time);
      if (Number.isFinite(startMs)) {
        return Math.max(0, (nowMs - startMs) / 60_000);
      }
    }
    if (latestCompleted?.duration_minutes != null) {
      return latestCompleted.duration_minutes;
    }
    return null;
  }, [activeFast, latestCompleted, nowMs]);

  const pct =
    elapsedMinutes != null && targetMinutes > 0
      ? Math.min(100, Math.round((elapsedMinutes / targetMinutes) * 100))
      : 0;

  const headline =
    elapsedMinutes != null ? formatHoursMinutes(elapsedMinutes) : '—';

  const statusLine = activeFast
    ? t('diary.overview.fastProgress', '{{pct}}% of a {{hours}} h fast', {
        pct,
        hours: targetHours,
      })
    : latestCompleted
      ? t('diary.overview.lastFast', 'Last fast · goal {{hours}} h', {
          hours: targetHours,
        })
      : t('diary.overview.noActiveFast', 'No active fast · goal {{hours}} h', {
          hours: targetHours,
        });

  return (
    <button
      type="button"
      onClick={onOpen}
      className="sf-card group flex flex-col rounded-2xl border border-border/80 bg-card p-4 text-left shadow-xs transition-all hover:border-primary/40"
    >
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <Timer className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
            {t('reports.fasting.insightsTab', 'Fasting')}
          </p>
          <p className="truncate text-xl font-bold leading-tight tabular-nums text-foreground">
            {headline}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col justify-center">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-amber-500/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-400 transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 truncate text-xs text-muted-foreground">
          {statusLine}
        </p>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Coffee className="h-3.5 w-3.5" />
          {t('diary.overview.caffeineShort', '{{mg}} mg caffeine', {
            mg: Math.round(caffeineMg ?? 0),
          })}
        </span>
        {restingHr != null && (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Heart className="h-3.5 w-3.5" />
            {t('diary.overview.restingHrShort', '{{bpm}} bpm rest', {
              bpm: Math.round(restingHr),
            })}
          </span>
        )}
      </div>
    </button>
  );
};

const OverviewTrendsCard = ({
  selectedDate,
  stepsGoal,
  caffeineMg,
  isActingOnBehalf,
  showFasting,
}: OverviewTrendsCardProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { timezone } = usePreferences();
  const sleepGradId = useId();
  const stepsGradId = useId();

  const endDate = selectedDate || todayInZone(timezone);
  const startDate = addDays(endDate, -(SPARK_DAYS - 1));
  const dayAxis = useMemo(() => buildDayAxis(endDate, SPARK_DAYS), [endDate]);

  const { data: sleepEntries } = useSleepEntriesQuery(startDate, endDate);
  const { data: recentMeasurements } = useRecentStandardMeasurements(
    startDate,
    endDate
  );
  const { data: todayStepsData } = useDailySteps(endDate);

  // Sleep 14-day series
  const { sleepSeries, latestSleepHours, latestSleepScore, latestRestingHr } =
    useMemo(() => {
      const byDay = new Map<
        string,
        { hours: number; score: number | null; rhr: number | null }
      >();
      for (const entry of sleepEntries ?? []) {
        const secs = entry.time_asleep_in_seconds ?? entry.duration_in_seconds;
        if (!secs || secs <= 0) continue;
        const hours = secs / 3600;
        const existing = byDay.get(entry.entry_date);
        const score = entry.sparky_sleep_score ?? entry.sleep_score ?? null;
        if (!existing || hours > existing.hours) {
          byDay.set(entry.entry_date, {
            hours,
            score,
            rhr: entry.resting_heart_rate ?? existing?.rhr ?? null,
          });
        }
      }

      const points = dayAxis
        .map((date) => {
          const rec = byDay.get(date);
          return rec ? { date, value: Number(rec.hours.toFixed(1)) } : null;
        })
        .filter((p): p is { date: string; value: number } => p !== null);

      const latestDay =
        byDay.get(endDate) ??
        [...byDay.entries()].sort(([a], [b]) => b.localeCompare(a))[0]?.[1] ??
        null;

      return {
        sleepSeries: points,
        latestSleepHours: latestDay?.hours ?? null,
        latestSleepScore: latestDay?.score ?? null,
        latestRestingHr: latestDay?.rhr ?? null,
      };
    }, [sleepEntries, dayAxis, endDate]);

  // Steps 14-day series
  const effectiveStepsGoal =
    stepsGoal && stepsGoal > 0 ? stepsGoal : DEFAULT_STEPS_GOAL;
  const { stepsSeries, currentSteps } = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const row of recentMeasurements ?? []) {
      if (row.steps != null && Number(row.steps) > 0) {
        byDay.set(row.entry_date, Number(row.steps));
      }
    }
    if (todayStepsData?.steps && todayStepsData.steps > 0) {
      byDay.set(endDate, todayStepsData.steps);
    }

    const points = dayAxis
      .map((date) => {
        const val = byDay.get(date);
        return val != null ? { date, value: val } : null;
      })
      .filter((p): p is { date: string; value: number } => p !== null);

    return {
      stepsSeries: points,
      currentSteps: byDay.get(endDate) ?? null,
    };
  }, [recentMeasurements, todayStepsData, dayAxis, endDate]);

  const stepsPct =
    currentSteps != null
      ? Math.round((currentSteps / effectiveStepsGoal) * 100)
      : null;

  const showWeightCard = !isActingOnBehalf;
  const showFastingCard = !isActingOnBehalf && showFasting;
  const cardCount = 2 + (showWeightCard ? 1 : 0) + (showFastingCard ? 1 : 0);

  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-3.5 sm:grid-cols-2',
        cardCount === 4 && 'xl:grid-cols-4',
        cardCount === 3 && 'xl:grid-cols-3'
      )}
    >
      {/* Sleep Sparkline */}
      <button
        type="button"
        onClick={() => navigate('/reports')}
        className="sf-card group flex flex-col rounded-2xl border border-border/80 bg-card p-4 text-left shadow-xs transition-all hover:border-primary/40"
      >
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400">
            <Moon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
              {t('checkIn.tabs.sleep', 'Sleep')}
            </p>
            <p className="truncate text-xl font-bold leading-tight tabular-nums text-foreground">
              {latestSleepHours != null
                ? `${latestSleepHours.toFixed(1)} h`
                : '—'}
            </p>
          </div>
        </div>

        <div className="mt-3 h-14 w-full" aria-hidden="true">
          {sleepSeries.length >= 2 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={sleepSeries}
                margin={{ top: 4, right: 2, left: 2, bottom: 2 }}
              >
                <defs>
                  <linearGradient id={sleepGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <YAxis hide domain={[0, 'dataMax + 1']} />
                <ReferenceLine
                  y={SLEEP_GOAL_HOURS}
                  stroke="hsl(var(--muted-foreground))"
                  strokeDasharray="3 3"
                  strokeOpacity={0.45}
                />
                <Tooltip
                  formatter={(val) => [`${val} h`, '']}
                  labelFormatter={(label) => String(label)}
                  contentStyle={{
                    fontSize: '11px',
                    padding: '4px 8px',
                    borderRadius: '8px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#7c3aed"
                  strokeWidth={2}
                  fill={`url(#${sleepGradId})`}
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center text-xs text-muted-foreground">
              {t('diary.overview.needsMoreEntries', 'Not enough history yet')}
            </div>
          )}
        </div>

        <p className="mt-2 truncate text-xs text-muted-foreground">
          {latestSleepScore != null
            ? t(
                'diary.overview.sleepScoreGoal',
                'Score {{score}} · goal {{hours}} h',
                {
                  score: Math.round(latestSleepScore),
                  hours: SLEEP_GOAL_HOURS,
                }
              )
            : t('diary.overview.sleepGoalOnly', 'Goal {{hours}} h', {
                hours: SLEEP_GOAL_HOURS,
              })}
        </p>
      </button>

      {/* Steps Sparkline */}
      <button
        type="button"
        onClick={() => navigate('/reports')}
        className="sf-card group flex flex-col rounded-2xl border border-border/80 bg-card p-4 text-left shadow-xs transition-all hover:border-primary/40"
      >
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Footprints className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
              {t('common.steps', 'Steps')}
            </p>
            <p className="truncate text-xl font-bold leading-tight tabular-nums text-foreground">
              {currentSteps != null ? currentSteps.toLocaleString() : '—'}
            </p>
          </div>
        </div>

        <div className="mt-3 h-14 w-full" aria-hidden="true">
          {stepsSeries.length >= 2 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={stepsSeries}
                margin={{ top: 4, right: 2, left: 2, bottom: 2 }}
              >
                <defs>
                  <linearGradient id={stepsGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#16a34a" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#16a34a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <YAxis hide domain={[0, 'dataMax + 500']} />
                <ReferenceLine
                  y={effectiveStepsGoal}
                  stroke="hsl(var(--muted-foreground))"
                  strokeDasharray="3 3"
                  strokeOpacity={0.45}
                />
                <Tooltip
                  formatter={(val) => [Number(val).toLocaleString(), '']}
                  labelFormatter={(label) => String(label)}
                  contentStyle={{
                    fontSize: '11px',
                    padding: '4px 8px',
                    borderRadius: '8px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#16a34a"
                  strokeWidth={2}
                  fill={`url(#${stepsGradId})`}
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center text-xs text-muted-foreground">
              {t('diary.overview.needsMoreEntries', 'Not enough history yet')}
            </div>
          )}
        </div>

        <p className="mt-2 truncate text-xs text-muted-foreground">
          {stepsPct != null
            ? t('diary.overview.stepsGoalProgress', '{{pct}}% of {{goal}}', {
                pct: stepsPct,
                goal: effectiveStepsGoal.toLocaleString(),
              })
            : t('diary.overview.stepsGoalOnly', 'Goal {{goal}}', {
                goal: effectiveStepsGoal.toLocaleString(),
              })}
        </p>
      </button>

      {showWeightCard && (
        <WeightTrendTile
          selectedDate={endDate}
          onOpen={() => navigate('/reports')}
        />
      )}

      {showFastingCard && (
        <FastingTrendTile
          caffeineMg={caffeineMg}
          restingHr={latestRestingHr}
          onOpen={() => navigate('/checkin')}
        />
      )}
    </div>
  );
};

export default OverviewTrendsCard;
