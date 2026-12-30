import { Input } from '@/components/ui/input';
import { DurationInput } from '@/components/DurationInput';
import { NumericInput } from '@/components/NumericInput';
import { Label } from '@/components/ui/label';
import { useTranslation } from 'react-i18next';
import { usePreferences } from '@/contexts/PreferencesContext';
import { kcalFromEnergyInput, shownEnergyInput } from '@/utils/energyInput';
import {
  TARGET_PACE_MAX,
  TARGET_RPE_MAX,
  TARGET_RPE_MIN,
  cardioPaceUnit,
  exerciseDistanceDecimals,
  exerciseDistanceUnitLabel,
  paceFromSecondsPerKm,
  paceToSecondsPerKm,
  type ExerciseDistanceUnit,
} from '@workspace/shared';

interface CardioLogProps {
  durationMinutes: number | '';
  /** In `distanceUnit`. */
  distance: number | null | '';
  caloriesBurned: number | '';
  avgHeartRate: number | '';
  rpe: number | null | '';
  distanceUnit: ExerciseDistanceUnit;
  onDurationChange: (v: number | '') => void;
  onDistanceChange: (v: number | '') => void;
  onCaloriesChange: (v: number | '') => void;
  onAvgHeartRateChange: (v: number | '') => void;
  onRpeChange: (v: number | null | '') => void;
  /** A template or plan: only what can be planned (no calories, no heart rate). */
  simplified?: boolean;
  /** `simplified` only: target pace in seconds per km, and target RPE. */
  targetPace?: number | null;
  targetRpe?: number | null;
  onTargetPaceChange?: (secondsPerKm: number | null) => void;
  onTargetRpeChange?: (v: number | null) => void;
}

export const CardioLog = ({
  durationMinutes,
  distance,
  caloriesBurned,
  avgHeartRate,
  rpe,
  distanceUnit,
  onDurationChange,
  onDistanceChange,
  onCaloriesChange,
  onAvgHeartRateChange,
  onRpeChange,
  simplified = false,
  targetPace = null,
  targetRpe = null,
  onTargetPaceChange,
  onTargetRpeChange,
}: CardioLogProps) => {
  const { t } = useTranslation();
  // `caloriesBurned` is kcal; the field shows and takes the account's unit.
  const {
    energyUnit,
    getEnergyUnitString,
    distanceUnit: accountUnit,
  } = usePreferences();
  const paceUnit = cardioPaceUnit(distanceUnit, accountUnit);
  const paceLabel = t('workout.targetPace', 'Target pace (m:ss /{{unit}})', {
    unit: exerciseDistanceUnitLabel(paceUnit),
  });

  return (
    <div className="rounded-xl border border-border/55 bg-muted/15 p-3.5 grid grid-cols-2 md:grid-cols-4 gap-3">
      <div className="flex flex-col gap-1.5">
        <Label className="text-[11px] font-medium text-muted-foreground">
          {t('workout.durationClock', 'Duration (m:ss)')}
        </Label>
        <DurationInput
          className="h-9 text-sm bg-background/80"
          aria-label={t('workout.durationClock', 'Duration (m:ss)')}
          seconds={durationMinutes === '' ? null : durationMinutes * 60}
          onSecondsChange={(v) => onDurationChange(v === null ? '' : v / 60)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-[11px] font-medium text-muted-foreground">
          {t('workout.distance2', 'Distance ({{distanceUnit}})', {
            distanceUnit: exerciseDistanceUnitLabel(distanceUnit),
          })}
        </Label>
        <NumericInput
          className="h-9 text-sm bg-background/80"
          decimals={exerciseDistanceDecimals(distanceUnit)}
          step={distanceUnit === 'm' ? 1 : 0.01}
          min={0}
          value={distance === '' ? null : distance}
          onValueChange={(v) => onDistanceChange(v ?? '')}
        />
      </div>

      {!simplified && (
        <>
          <div className="flex flex-col gap-1.5">
            <Label className="text-[11px] font-medium text-muted-foreground">
              {t('workout.calories', 'Calories')} (
              {getEnergyUnitString(energyUnit)})
            </Label>
            <Input
              className="h-9 text-sm bg-background/80"
              type="number"
              value={shownEnergyInput(caloriesBurned, energyUnit)}
              placeholder={t('workout.caloriesAuto', 'Auto')}
              onChange={(e) =>
                onCaloriesChange(
                  kcalFromEnergyInput(
                    e.target.value === '' ? '' : Number(e.target.value),
                    energyUnit
                  )
                )
              }
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-[11px] font-medium text-muted-foreground">
              {t('workout.avgHr', 'Avg HR (bpm)')}
            </Label>
            <Input
              className="h-9 text-sm bg-background/80"
              type="number"
              value={avgHeartRate}
              onChange={(e) =>
                onAvgHeartRateChange(
                  e.target.value === '' ? '' : Number(e.target.value)
                )
              }
            />
          </div>
        </>
      )}

      {simplified ? (
        <>
          <div className="flex flex-col gap-1.5">
            <Label className="text-[11px] font-medium text-muted-foreground">
              {paceLabel}
            </Label>
            <DurationInput
              className="h-9 text-sm bg-background/80"
              aria-label={paceLabel}
              seconds={
                targetPace === null
                  ? null
                  : paceFromSecondsPerKm(targetPace, paceUnit)
              }
              onSecondsChange={(v) => {
                // A pace of 0:00 is no pace; one over the limit is not taken,
                // since the server refuses it.
                const pace = v ? paceToSecondsPerKm(v, paceUnit) : null;
                if (pace === null || pace <= TARGET_PACE_MAX) {
                  onTargetPaceChange?.(pace);
                }
              }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-[11px] font-medium text-muted-foreground">
              {t('workout.targetRpe', 'Target RPE')}
            </Label>
            <Input
              className="h-9 text-sm bg-background/80"
              type="number"
              min={TARGET_RPE_MIN}
              max={TARGET_RPE_MAX}
              step="0.5"
              placeholder="1-10"
              aria-label={t('workout.targetRpe', 'Target RPE')}
              value={targetRpe ?? ''}
              onChange={(e) => {
                const value =
                  e.target.value === '' ? null : Number(e.target.value);
                // Out of range is not taken, since the server refuses it.
                if (
                  value === null ||
                  (value >= TARGET_RPE_MIN && value <= TARGET_RPE_MAX)
                ) {
                  onTargetRpeChange?.(value);
                }
              }}
            />
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Label className="text-[11px] font-medium text-muted-foreground">
            {t('workout.rpe', 'RPE')}
          </Label>
          <Input
            className="h-9 text-sm bg-background/80"
            type="number"
            min="0"
            max="10"
            step="0.5"
            placeholder="1-10"
            value={rpe ?? ''}
            onChange={(e) =>
              onRpeChange(e.target.value === '' ? null : Number(e.target.value))
            }
          />
        </div>
      )}
    </div>
  );
};
