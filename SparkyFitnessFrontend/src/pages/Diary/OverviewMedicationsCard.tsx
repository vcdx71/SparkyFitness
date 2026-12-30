import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Check, Pill } from 'lucide-react';
import {
  assignEntriesToDues,
  clockInZone,
  doseSlotKey,
  formatDoseWithTotal,
  getDueDosesForDate,
  localDateTimeToUtc,
  type MedicationWithMeal,
} from '@workspace/shared';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useCreateMedicationEntryMutation } from '@/hooks/useMedications';
import { formatTimeOfDayString } from '@/utils/timeFormatters';
import { translateMealRelation } from '@/pages/Medications/medicationUtils';
import type { MedicationDetail, MedicationEntry } from '@/types/medications';
import { cn } from '@/lib/utils';

interface OverviewMedicationsCardProps {
  selectedDate: string;
  meds: MedicationDetail[];
  entries: MedicationEntry[];
  canWrite: boolean;
}

const MAX_VISIBLE_DOSES = 6;

const OverviewMedicationsCard = ({
  selectedDate,
  meds,
  entries,
  canWrite,
}: OverviewMedicationsCardProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { timezone, timeFormat } = usePreferences();
  const createEntry = useCreateMedicationEntryMutation();

  const dueDoses = useMemo(
    () => getDueDosesForDate(meds, selectedDate, timezone),
    [meds, selectedDate, timezone]
  );

  const entryBySlot = useMemo(
    () => assignEntriesToDues(dueDoses, entries, timezone),
    [dueDoses, entries, timezone]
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

  if (dueDoses.length === 0) return null;

  const visible = dueDoses.slice(0, MAX_VISIBLE_DOSES);
  const remainingCount = dueDoses.length - visible.length;

  const handleTake = (due: (typeof dueDoses)[number]) => {
    const med = due.medication;
    // GLP-1 injectables need injection site selection on the Medications page
    if (med.is_glp1 && med.type_id === 'injection') {
      navigate('/medications');
      return;
    }
    const clock = clockInZone(timezone);
    const takenAt = localDateTimeToUtc(
      `${selectedDate}T${clock.slice(0, 5)}`,
      timezone
    ).toISOString();
    const doseAmount = due.schedule.dose_amount ?? med.dose_amount ?? 1;
    createEntry.mutate({
      medication_id: med.id,
      schedule_id: due.schedule.id,
      status: 'taken',
      taken_at: takenAt,
      entry_date: selectedDate,
      dose_amount_snapshot: doseAmount,
      dose_unit_snapshot: med.dose_unit ?? undefined,
    });
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Pill className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                {t(
                  'diary.overview.medsProgress',
                  '{{taken}} of {{total}} taken',
                  {
                    taken: takenCount,
                    total: dueDoses.length,
                  }
                )}
              </p>
              <h3 className="text-base font-bold leading-tight text-foreground">
                {t('nav.medications', 'Medications')}
              </h3>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/medications')}
            className="h-8 gap-1 rounded-full px-3 text-xs"
          >
            {t('common.all', 'All')}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((due) => {
            const slotKey = doseSlotKey(due.medication.id, due.schedule.id);
            const entry = entryBySlot.get(slotKey);
            const isTaken =
              entry?.status === 'taken' || entry?.status === 'prn_taken';
            const isSkipped = entry?.status === 'skipped';
            const med = due.medication;
            const title = med.display_name || med.name;
            const doseSummary = formatDoseWithTotal(med, due.schedule);
            const timeText = due.schedule.time_of_day
              ? formatTimeOfDayString(due.schedule.time_of_day, timeFormat)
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
                  'flex items-center justify-between gap-2.5 rounded-xl border border-border/70 bg-muted/35 px-3 py-2.5 transition-colors',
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
                ) : canWrite ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={createEntry.isPending}
                    onClick={() => handleTake(due)}
                    className="h-7 shrink-0 rounded-full border-amber-500/35 bg-amber-500/10 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                  >
                    {t('medications.take', 'Take')}
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
        {remainingCount > 0 && (
          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={() => navigate('/medications')}
              className="text-xs font-medium text-primary hover:underline"
            >
              {t('diary.overview.moreDoses', '+{{count}} more scheduled', {
                count: remainingCount,
              })}
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default OverviewMedicationsCard;
