import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Award,
  Check,
  Droplet,
  Dumbbell,
  Pill,
  Plus,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import {
  assignEntriesToDues,
  clockInZone,
  doseSlotKey,
  entryCaloriesCounted,
  formatDoseWithTotal,
  getDueDosesForDate,
  localDateTimeToUtc,
  type AchievementsOverview,
  type ChallengeSummary,
  type MedicationWithMeal,
} from '@workspace/shared';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWaterContainer } from '@/contexts/WaterContainerContext';
import {
  useFoodWaterIntakeQuery,
  useManualWaterIntakeQuery,
  useUpdateWaterIntakeMutation,
  useWaterGoalQuery,
  useWaterIntakeQuery,
} from '@/hooks/Diary/useWaterIntake';
import { useDailyExerciseStats } from '@/hooks/Diary/useDailyProgress';
import { useWorkoutPresets } from '@/hooks/Exercises/useWorkoutPresets';
import { useTrainingBreaks } from '@/hooks/Exercises/useTrainingBreaks';
import { useCreateMedicationEntryMutation } from '@/hooks/useMedications';
import {
  convertMlToSelectedUnit,
  getEnergyUnitString,
} from '@/utils/nutritionCalculations';
import { describeContainerPress } from '@/utils/waterContainerLabels';
import { formatTimeOfDayString } from '@/utils/timeFormatters';
import { translateMealRelation } from '@/pages/Medications/medicationUtils';
import TimeOffCard from '@/pages/Exercises/TimeOff/TimeOffCard';
import type { MedicationDetail, MedicationEntry } from '@/types/medications';
import { cn } from '@/lib/utils';

interface OverviewActivityRowProps {
  selectedDate: string;
  userId?: string | null;
  showMedications: boolean;
  canWriteMedications: boolean;
  meds: MedicationDetail[];
  medEntries: MedicationEntry[];
  challenges: ChallengeSummary[];
  achievements?: AchievementsOverview;
  onOpenWaterDetails: () => void;
  onOpenExerciseDetails: () => void;
}

const MAX_COMPACT_MEDS = 3;
const MAX_OVERVIEW_DRINK_PRESETS = 6;

const OverviewActivityRow = ({
  selectedDate,
  userId,
  showMedications,
  canWriteMedications,
  meds,
  medEntries,
  challenges,
  achievements,
  onOpenWaterDetails,
  onOpenExerciseDetails,
}: OverviewActivityRowProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isActingOnBehalf } = useActiveUser();
  const { data: timeOff } = useTrainingBreaks(!isActingOnBehalf);
  const {
    timezone,
    timeFormat,
    water_display_unit,
    energyUnit,
    convertEnergy,
  } = usePreferences();

  // --- Water ---
  const effectiveUserId = userId || user?.id;
  const { activeContainer, standardContainers, quickAddPresets } =
    useWaterContainer();
  const currentContainer = activeContainer ?? standardContainers[0] ?? null;
  const { data: waterGoalMl = 1920 } = useWaterGoalQuery(
    selectedDate,
    effectiveUserId
  );
  const { data: waterMl = 0 } = useWaterIntakeQuery(
    selectedDate,
    effectiveUserId
  );
  const { data: manualWaterMl = 0 } = useManualWaterIntakeQuery(
    selectedDate,
    effectiveUserId
  );
  const { data: foodWaterMl = 0 } = useFoodWaterIntakeQuery(
    selectedDate,
    effectiveUserId
  );
  const { mutate: updateWaterIntake, isPending: updatingWater } =
    useUpdateWaterIntakeMutation();

  const containerUnitIsMeaningful =
    !!currentContainer &&
    (!currentContainer.linked_food_id || currentContainer.volume > 0);
  const waterUnit = containerUnitIsMeaningful
    ? currentContainer.unit
    : water_display_unit;
  const waterDecimals = waterUnit === 'oz' ? 1 : waterUnit === 'liter' ? 2 : 0;

  const waterDisplayVal = parseFloat(
    convertMlToSelectedUnit(waterMl, waterUnit).toFixed(waterDecimals)
  );
  const waterGoalVal = parseFloat(
    convertMlToSelectedUnit(waterGoalMl, waterUnit).toFixed(waterDecimals)
  );
  const foodWaterVal = parseFloat(
    convertMlToSelectedUnit(foodWaterMl, waterUnit).toFixed(waterDecimals)
  );
  const waterPct =
    waterGoalMl > 0
      ? Math.min(100, Math.round((waterMl / waterGoalMl) * 100))
      : 0;

  const perDrinkMl = useMemo(() => {
    if (!currentContainer) return 250;
    const servings = Math.max(1, currentContainer.servings_per_container || 1);
    const hasVol =
      !currentContainer.linked_food_id || currentContainer.volume > 0;
    const linkedSize =
      Number(currentContainer.linked_variant_serving_size) || 0;
    const linkedWater =
      Number(currentContainer.linked_variant_water_ml ?? 0) *
      Number(currentContainer.linked_quantity ?? 1);
    const base = hasVol
      ? currentContainer.volume / servings
      : linkedSize > 0
        ? linkedWater / linkedSize
        : linkedWater;
    return Math.max(1, base * Number(currentContainer.hydration_factor ?? 1));
  }, [currentContainer]);

  const stepSingle = parseFloat(
    convertMlToSelectedUnit(perDrinkMl, waterUnit).toFixed(waterDecimals)
  );
  const stepDouble = parseFloat(
    convertMlToSelectedUnit(perDrinkMl * 2, waterUnit).toFixed(waterDecimals)
  );

  const adjustWater = (changeDrinks: number, containerId?: number | null) => {
    if (!effectiveUserId) return;
    updateWaterIntake({
      user_id: effectiveUserId,
      entry_date: selectedDate,
      change_drinks: changeDrinks,
      container_id:
        containerId !== undefined
          ? containerId
          : (currentContainer?.id ?? null),
    });
  };

  const quickDrinkButtons = useMemo(() => {
    if (quickAddPresets.length > 0) {
      return {
        items: quickAddPresets.slice(0, MAX_OVERVIEW_DRINK_PRESETS),
        overflow: Math.max(
          0,
          quickAddPresets.length - MAX_OVERVIEW_DRINK_PRESETS
        ),
      };
    }
    const secondaryContainers = standardContainers.filter(
      (c) => c.id !== currentContainer?.id
    );
    return {
      items: secondaryContainers.slice(0, MAX_OVERVIEW_DRINK_PRESETS),
      overflow: Math.max(
        0,
        secondaryContainers.length - MAX_OVERVIEW_DRINK_PRESETS
      ),
    };
  }, [quickAddPresets, standardContainers, currentContainer]);

  // --- Medications ---
  const createMedEntry = useCreateMedicationEntryMutation();
  const dueDoses = useMemo(
    () =>
      showMedications && meds.length > 0
        ? getDueDosesForDate(meds, selectedDate, timezone)
        : [],
    [showMedications, meds, selectedDate, timezone]
  );
  const entryBySlot = useMemo(
    () => assignEntriesToDues(dueDoses, medEntries, timezone),
    [dueDoses, medEntries, timezone]
  );
  const takenCount = useMemo(
    () =>
      dueDoses.filter((due) => {
        const entry = entryBySlot.get(
          doseSlotKey(due.medication.id, due.schedule.id)
        );
        return entry?.status === 'taken' || entry?.status === 'prn_taken';
      }).length,
    [dueDoses, entryBySlot]
  );

  const handleTakeMed = (due: (typeof dueDoses)[number]) => {
    const med = due.medication;
    if (med.is_glp1 && med.type_id === 'injection') {
      navigate('/medications');
      return;
    }
    const clock = clockInZone(timezone);
    const takenAt = localDateTimeToUtc(
      `${selectedDate}T${clock.slice(0, 5)}`,
      timezone
    ).toISOString();
    createMedEntry.mutate({
      medication_id: med.id,
      schedule_id: due.schedule.id,
      status: 'taken',
      taken_at: takenAt,
      entry_date: selectedDate,
      dose_amount_snapshot: due.schedule.dose_amount ?? med.dose_amount ?? 1,
      dose_unit_snapshot: med.dose_unit ?? undefined,
    });
  };

  // --- Sessions & Streaks ---
  const { data: exerciseStats } = useDailyExerciseStats(selectedDate);
  const { data: workoutPresets } = useWorkoutPresets(
    effectiveUserId ?? undefined,
    1,
    3
  );
  const energyUnitStr = getEnergyUnitString(energyUnit);

  const loggedSessions = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      meta: string;
      kcal: number;
    }> = [];
    for (const item of exerciseStats?.entries ?? []) {
      if (item.type === 'preset') {
        const exercises = item.exercises ?? [];
        const kcal = exercises.reduce(
          (acc, e) => acc + Number(entryCaloriesCounted(e)),
          0
        );
        list.push({
          id: item.id,
          title:
            item.name || t('diary.overview.workoutPreset', 'Workout Session'),
          meta: t('diary.overview.exerciseCount', '{{count}} exercises', {
            count: exercises.length,
          }),
          kcal: Math.round(convertEnergy(kcal, 'kcal', energyUnit)),
        });
      } else if (item.type === 'individual') {
        const name = item.exercise_snapshot?.name || item.name || '';
        if (name === 'Active Calories') continue;
        const kcal = Math.round(
          convertEnergy(Number(entryCaloriesCounted(item)), 'kcal', energyUnit)
        );
        const mins = item.duration_minutes
          ? `${Math.round(item.duration_minutes)} min`
          : null;
        const src = item.source ? item.source : null;
        list.push({
          id: item.id,
          title: name || t('diary.exercise', 'Exercise'),
          meta: [src, mins].filter(Boolean).join(' · '),
          kcal,
        });
      }
    }
    return list.slice(0, 2);
  }, [exerciseStats?.entries, convertEnergy, energyUnit, t]);

  const featuredPreset = workoutPresets?.presets?.[0] ?? null;
  const featuredChallenge = challenges[0] ?? null;

  const visibleMedsCard = showMedications;

  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-4 md:grid-cols-2',
        visibleMedsCard ? 'xl:grid-cols-3' : 'xl:grid-cols-2'
      )}
    >
      {/* Card 1: Compact Hydration / Water Intake */}
      <section className="sf-card flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <Droplet className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                {t('diary.overview.hydrationEyebrow', 'Hydration')}
              </p>
              <h3 className="truncate text-base font-bold leading-tight text-foreground">
                {t('diary.waterIntake', 'Water Intake')}
              </h3>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold tabular-nums text-muted-foreground">
              {waterPct}%
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onOpenWaterDetails}
              title={t('diary.overview.waterDetails', 'Drinks & containers')}
              aria-label={t(
                'diary.overview.waterDetails',
                'Drinks & containers'
              )}
              className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-4 pt-4">
          {/* Sleek pill bottle gauge */}
          <button
            type="button"
            onClick={onOpenWaterDetails}
            aria-label={t('diary.overview.waterDetails', 'Drinks & containers')}
            className="relative h-24 w-11 shrink-0 overflow-hidden rounded-full border-2 border-sky-400/75 bg-muted/40 transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-sky-500 to-sky-300 transition-[height] duration-500"
              style={{ height: `${waterPct}%` }}
            />
          </button>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div>
              <p className="truncate tabular-nums">
                <span className="text-2xl font-bold text-foreground">
                  {waterDisplayVal.toLocaleString()}
                </span>{' '}
                <span className="text-sm text-muted-foreground">
                  / {waterGoalVal.toLocaleString()} {waterUnit}
                </span>
              </p>
              {foodWaterVal > 0 && (
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {t('foodDiary.waterIntake.fromFood', {
                    volume: foodWaterVal,
                    unit: waterUnit,
                  })}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={updatingWater || manualWaterMl <= 0}
                onClick={() => adjustWater(-1)}
                className="h-8 rounded-full px-3 text-xs font-semibold tabular-nums"
              >
                −{stepSingle}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={updatingWater}
                onClick={() => adjustWater(1)}
                className="h-8 rounded-full px-3.5 text-xs font-semibold tabular-nums shadow-xs"
              >
                +{stepSingle} {waterUnit}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={updatingWater}
                onClick={() => adjustWater(2)}
                className="h-8 rounded-full px-3 text-xs font-semibold tabular-nums"
              >
                +{stepDouble} {waterUnit}
              </Button>
            </div>
          </div>
        </div>

        {/* Quick-Add Drink Presets (up to 6) */}
        <div className="mt-4 border-t border-border/60 pt-3">
          {quickDrinkButtons.items.length > 0 ? (
            <>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                  {t('drink_presets.quickAdd', 'Quick-Add Drinks')}
                </span>
                {quickDrinkButtons.overflow > 0 && (
                  <button
                    type="button"
                    onClick={onOpenWaterDetails}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    {t('diary.overview.morePresets', '+{{count}} more', {
                      count: quickDrinkButtons.overflow,
                    })}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {quickDrinkButtons.items.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={updatingWater}
                    onClick={() => adjustWater(1, preset.id)}
                    className="group flex items-center justify-between gap-1.5 rounded-xl border border-border/70 bg-muted/30 px-2.5 py-1.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/55 disabled:opacity-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {preset.name}
                      </p>
                      <p className="flex items-center gap-1 truncate text-[10px] text-muted-foreground">
                        <span className="truncate">
                          {describeContainerPress(preset, { nonMlDecimals: 1 })}
                        </span>
                        {preset.hydration_factor === 0 && (
                          <span className="shrink-0 font-mono text-[9px] text-amber-600 dark:text-amber-400">
                            {t(
                              'foodDiary.waterIntake.zeroPercentWater',
                              '0% water'
                            )}
                          </span>
                        )}
                      </p>
                    </div>
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/12 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <Plus className="h-3 w-3" />
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenWaterDetails}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/70 py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('diary.overview.addDrinkPresets', 'Add quick-add drinks')}
            </button>
          )}
        </div>
      </section>

      {/* Card 2: Compact Medications */}
      {visibleMedsCard && (
        <section className="sf-card flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Pill className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                  {dueDoses.length > 0
                    ? t(
                        'diary.overview.medsProgress',
                        '{{taken}} of {{total}} taken',
                        { taken: takenCount, total: dueDoses.length }
                      )
                    : t('diary.overview.medsEmptyEyebrow', 'Schedule')}
                </p>
                <h3 className="truncate text-base font-bold leading-tight text-foreground">
                  {t('nav.medications', 'Medications')}
                </h3>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate('/medications')}
              className="h-8 gap-1 rounded-full px-3 text-xs font-medium"
            >
              {t('common.all', 'All')}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="mt-4 flex flex-1 flex-col space-y-2">
            {dueDoses.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border/70 py-6 text-center text-xs text-muted-foreground">
                {t(
                  'diary.overview.noMedsDue',
                  'No doses scheduled for this day.'
                )}
              </p>
            ) : (
              <>
                {dueDoses.slice(0, MAX_COMPACT_MEDS).map((due) => {
                  const slotKey = doseSlotKey(
                    due.medication.id,
                    due.schedule.id
                  );
                  const entry = entryBySlot.get(slotKey);
                  const isTaken =
                    entry?.status === 'taken' || entry?.status === 'prn_taken';
                  const isSkipped = entry?.status === 'skipped';
                  const med = due.medication;
                  const title = med.display_name || med.name;
                  const doseSummary = formatDoseWithTotal(med, due.schedule);
                  const timeText = due.schedule.time_of_day
                    ? formatTimeOfDayString(
                        due.schedule.time_of_day,
                        timeFormat
                      )
                    : null;
                  const mealText = due.schedule.with_meal
                    ? translateMealRelation(
                        due.schedule.with_meal as MedicationWithMeal
                      )
                    : null;
                  const meta = [timeText, doseSummary, mealText]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <div
                      key={slotKey}
                      className={cn(
                        'flex items-center justify-between gap-2.5 rounded-xl border border-border/60 bg-muted/30 px-3 py-2',
                        isTaken && 'border-emerald-500/30 bg-emerald-500/[0.06]'
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {title}
                        </p>
                        {meta && (
                          <p className="truncate text-xs text-muted-foreground">
                            {meta}
                          </p>
                        )}
                      </div>
                      {isTaken ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          <Check className="h-3 w-3" />
                          {t('medications.taken', 'Taken')}
                        </span>
                      ) : isSkipped ? (
                        <span className="inline-flex shrink-0 items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                          {t('medications.skipped', 'Skipped')}
                        </span>
                      ) : canWriteMedications ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={createMedEntry.isPending}
                          onClick={() => handleTakeMed(due)}
                          className="h-7 shrink-0 rounded-full border-amber-500/35 bg-amber-500/10 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                        >
                          {t('medications.take', 'Take')}
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
                {dueDoses.length > MAX_COMPACT_MEDS && (
                  <button
                    type="button"
                    onClick={() => navigate('/medications')}
                    className="self-end text-xs font-medium text-primary hover:underline"
                  >
                    {t(
                      'diary.overview.moreDoses',
                      '+{{count}} more scheduled',
                      {
                        count: dueDoses.length - MAX_COMPACT_MEDS,
                      }
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* Card 3: Training & Streaks / Today's Sessions */}
      <section className="sf-card flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <Dumbbell className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                {t('diary.overview.trainingEyebrow', 'Training & Streaks')}
              </p>
              <h3 className="truncate text-base font-bold leading-tight text-foreground">
                {t('diary.overview.todaysSessions', "Today's Sessions")}
              </h3>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenExerciseDetails}
            className="h-8 gap-1 rounded-full px-3 text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('diary.overview.logShort', 'Log')}
          </Button>
        </div>

        <div className="mt-4 flex flex-1 flex-col space-y-2">
          {selectedDate === timeOff?.today && (
            <TimeOffCard variant="diary" offerStart={false} />
          )}
          {loggedSessions.map((session) => (
            <button
              key={session.id}
              type="button"
              onClick={onOpenExerciseDetails}
              className="flex items-center justify-between gap-2.5 rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-left transition-colors hover:border-primary/40 hover:bg-muted/50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {session.title}
                </p>
                {session.meta && (
                  <p className="truncate text-xs text-muted-foreground">
                    {session.meta}
                  </p>
                )}
              </div>
              {session.kcal > 0 && (
                <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {session.kcal} {energyUnitStr}
                </span>
              )}
            </button>
          ))}

          {loggedSessions.length === 0 && featuredPreset && (
            <div className="flex items-center justify-between gap-2.5 rounded-xl border border-border/60 bg-muted/30 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {featuredPreset.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {t('diary.overview.presetReady', 'Workout preset ready')}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenExerciseDetails}
                className="h-7 shrink-0 rounded-full px-3 text-xs font-semibold"
              >
                {t('common.start', 'Start')}
              </Button>
            </div>
          )}

          {loggedSessions.length === 0 && !featuredPreset && (
            <button
              type="button"
              onClick={onOpenExerciseDetails}
              className="rounded-xl border border-dashed border-border/70 py-4 text-center text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {t(
                'diary.overview.noWorkoutsYet',
                'No workouts logged yet — tap to add'
              )}
            </button>
          )}

          {featuredChallenge && (
            <button
              type="button"
              onClick={() => navigate('/challenges')}
              className="flex items-center justify-between gap-2.5 rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-left transition-colors hover:border-primary/40 hover:bg-muted/50"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Trophy className="h-3.5 w-3.5 shrink-0 text-primary" />
                <p className="truncate text-sm font-semibold text-foreground">
                  {featuredChallenge.name}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-primary">
                {t('diary.overview.challengeMembers', '{{count}} active', {
                  count: featuredChallenge.member_count,
                })}
              </span>
            </button>
          )}

          {achievements && (
            <button
              type="button"
              onClick={() => navigate('/achievements')}
              className="flex items-center justify-between gap-2.5 rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-left transition-colors hover:border-primary/40 hover:bg-muted/50"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Award className="h-3.5 w-3.5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {t('nav.achievements', 'Achievements')}
                  </p>
                  {achievements.streak.weeks > 0 && (
                    <p className="truncate text-xs text-muted-foreground">
                      {t('diary.overview.weekStreak', '{{weeks}}-week streak', {
                        weeks: achievements.streak.weeks,
                      })}
                    </p>
                  )}
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-primary">
                {t('diary.overview.levelBadge', 'Lv {{level}}', {
                  level: achievements.level.level,
                })}
              </span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};

export default OverviewActivityRow;
