import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  MoreHorizontal,
  Pencil,
  Pill,
  Plus,
  RotateCcw,
  Syringe,
  Trash2,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import {
  adherenceBar,
  adherenceTier,
  assignEntriesToDues,
  computeAdherence,
  computeChecklistProgress,
  doseSlotKey,
  formatDoseWithTotal,
  formatStrengthPerUnit,
  getDueDosesForDate,
  getStockStatus,
  INJECTION_SITES,
  localDateTimeToUtc,
  utcToLocalDateTimeInput,
  type MedSubtype,
  type MedicationWithMeal,
  type SharedScheduleRule,
} from '@workspace/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DateTimeInput } from '@/components/ui/TimeInput';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import {
  useCreateMedicationEntryMutation,
  useDeleteInjectionEntryMutation,
  useDeleteMedicationEntryMutation,
  useLogGlpInjectionEntryMutation,
  useUpdateInjectionEntryMutation,
  useUpdateMedicationEntryMutation,
} from '@/hooks/useMedications';
import { cn } from '@/lib/utils';
import type {
  Medication,
  MedicationDetail,
  MedicationEntry,
  MedicationSchedule,
} from '@/types/medications';
import { formatTimeOfDayString } from '@/utils/timeFormatters';
import { MedTypeIcon } from './AddMedicationDialog';
import Glp1QuickLogDialog from './Glp1QuickLogDialog';
import GlpDailyCheckIn from './GlpDailyCheckIn';
import MedicationLogCalendar from './MedicationLogCalendar';
import {
  formatAllSchedulesSummary,
  translateMealRelation,
} from './medicationUtils';

export interface DueDose {
  medication: MedicationDetail;
  schedule: SharedScheduleRule & { id: string };
}

type TimeBucketId = 'morning' | 'midday' | 'evening' | 'bedtime' | 'anytime';

const TIME_BUCKET_ORDER: readonly TimeBucketId[] = [
  'morning',
  'midday',
  'evening',
  'bedtime',
  'anytime',
];

function bucketForTime(timeOfDay: string | null | undefined): TimeBucketId {
  if (!timeOfDay) return 'anytime';
  const hour = parseInt(timeOfDay.split(':')[0] ?? '', 10);
  if (Number.isNaN(hour)) return 'anytime';
  if (hour < 12) return 'morning';
  if (hour < 17) return 'midday';
  if (hour < 21) return 'evening';
  return 'bedtime';
}

// GLP-1 injectable doses are logged as injection entries (single source of truth with
// the Cabinet), same rule as Glp1Coach. Oral GLP-1 meds stay on the adherence path.
const isGlp1Injectable = (med: Medication) =>
  med.is_glp1 && med.type_id === 'injection';

export interface TodayMedicationsProps {
  selectedDate: string;
  today: string;
  meds: MedicationDetail[];
  entries: MedicationEntry[];
  recentEntries: MedicationEntry[];
  loadingMeds: boolean;
  loadingEntries: boolean;
  onSelectDate: (date: string) => void;
  onOpenCabinetItem?: (medId: string) => void;
  subtype?: MedSubtype;
}

export default function TodayMedications({
  selectedDate,
  today,
  meds,
  entries,
  recentEntries,
  loadingMeds,
  loadingEntries,
  onSelectDate,
  onOpenCabinetItem,
  subtype = 'all',
}: TodayMedicationsProps) {
  const { t } = useTranslation();
  const { timezone, formatTime, timeFormat } = usePreferences();
  const { hasPermission, activeUserName } = useActiveUser();

  const canViewGlpCheckIn = hasPermission('checkin');
  const hasGlpMed = meds.some((m) => m.is_glp1);

  const [logNotes, setLogNotes] = useState<Record<string, string>>({});
  const [notingSlot, setNotingSlot] = useState<string | null>(null);

  const [editingEntry, setEditingEntry] = useState<MedicationEntry | null>(
    null
  );
  const [editTime, setEditTime] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editSite, setEditSite] = useState('none');

  const [pendingInjection, setPendingInjection] = useState<{
    medication: MedicationDetail;
    takenAt: string;
    noteKey: string;
    notes: string | null;
  } | null>(null);

  const createEntryMutation = useCreateMedicationEntryMutation();
  const updateEntryMutation = useUpdateMedicationEntryMutation();
  const deleteEntryMutation = useDeleteMedicationEntryMutation();
  const logInjectionMutation = useLogGlpInjectionEntryMutation();
  const updateInjectionMutation = useUpdateInjectionEntryMutation();
  const deleteInjectionMutation = useDeleteInjectionEntryMutation();

  const isPending =
    createEntryMutation.isPending ||
    updateEntryMutation.isPending ||
    deleteEntryMutation.isPending ||
    logInjectionMutation.isPending ||
    updateInjectionMutation.isPending ||
    deleteInjectionMutation.isPending;

  const dueDoses = useMemo(() => {
    if (loadingMeds || meds.length === 0) return [];
    return getDueDosesForDate(meds, selectedDate, timezone);
  }, [meds, selectedDate, timezone, loadingMeds]);

  const entryBySlot = useMemo(
    () => assignEntriesToDues(dueDoses, entries, timezone),
    [dueDoses, entries, timezone]
  );
  const entryForDue = (due: DueDose) =>
    entryBySlot.get(doseSlotKey(due.medication.id, due.schedule.id));

  const prnMeds = useMemo(() => {
    return meds.filter((m) => {
      if (!m.is_active) return false;
      if (dueDoses.some((d) => d.medication.id === m.id)) return false;
      if (!m.schedules || m.schedules.length === 0) return true;
      return m.schedules.some(
        (s: MedicationSchedule) => s.schedule_type_id === 'prn'
      );
    });
  }, [meds, dueDoses]);

  const groupedSchedule = useMemo(() => {
    const map = new Map<TimeBucketId, DueDose[]>();
    for (const bucket of TIME_BUCKET_ORDER) map.set(bucket, []);
    for (const due of dueDoses) {
      const bucket = bucketForTime(due.schedule.time_of_day);
      map.get(bucket)?.push(due);
    }
    const labels: Record<TimeBucketId, string> = {
      morning: t('medications.today.groupMorning', 'Morning'),
      midday: t('medications.today.groupMidday', 'Midday'),
      evening: t('medications.today.groupEvening', 'Evening'),
      bedtime: t('medications.today.groupBedtime', 'Bedtime'),
      anytime: t('medications.today.groupAnytime', 'Any time'),
    };
    return TIME_BUCKET_ORDER.map((id) => {
      const list = [...(map.get(id) ?? [])].sort((a, b) => {
        const ta = a.schedule.time_of_day ?? '99:99';
        const tb = b.schedule.time_of_day ?? '99:99';
        if (ta !== tb) return ta.localeCompare(tb);
        return (a.medication.display_name || a.medication.name).localeCompare(
          b.medication.display_name || b.medication.name
        );
      });
      return { id, label: labels[id], dues: list };
    }).filter((g) => g.dues.length > 0);
  }, [dueDoses, t]);

  const { completed: completedDosesCount, pct: progressPercentage } = useMemo(
    () => computeChecklistProgress(dueDoses, entries, timezone),
    [dueDoses, entries, timezone]
  );

  const adherence14 = useMemo(
    () =>
      computeAdherence({
        medications: meds,
        entries: recentEntries,
        endDate: selectedDate,
        timezone,
      }),
    [meds, selectedDate, recentEntries, timezone]
  );

  const activeMeds = useMemo(() => meds.filter((m) => m.is_active), [meds]);

  const cabinetStockList = useMemo(() => {
    return activeMeds.map((med) => ({
      med,
      status: getStockStatus(med, today, timezone),
    }));
  }, [activeMeds, today, timezone]);

  const lowStockItems = useMemo(
    () =>
      cabinetStockList.filter(
        ({ status }) =>
          status != null && (status.level === 'low' || status.level === 'out')
      ),
    [cabinetStockList]
  );

  const nextGlpDue = useMemo(() => {
    return (
      dueDoses.find((d) => {
        if (!d.medication.is_glp1) return false;
        const entry = entryBySlot.get(
          doseSlotKey(d.medication.id, d.schedule.id)
        );
        return !(entry?.status === 'taken' || entry?.status === 'skipped');
      }) ?? null
    );
  }, [dueDoses, entryBySlot]);

  const handleLogScheduled = (
    due: DueDose,
    status: 'taken' | 'skipped' | 'snoozed'
  ) => {
    let scheduledFor = null;
    if (due.schedule.time_of_day) {
      try {
        const [h = '0', m = '0'] = due.schedule.time_of_day.split(':');
        scheduledFor = localDateTimeToUtc(
          `${selectedDate}T${h.padStart(2, '0')}:${m.padStart(2, '0')}`,
          timezone
        ).toISOString();
      } catch (e) {
        console.error(e);
      }
    }

    const slotId = due.schedule.id;
    const notesVal = logNotes[slotId]?.trim() || null;
    const takenAt =
      selectedDate === today
        ? new Date().toISOString()
        : `${selectedDate}T12:00:00.000Z`;
    const clearNote = () => {
      setLogNotes((prev) => {
        const copy = { ...prev };
        delete copy[slotId];
        return copy;
      });
      setNotingSlot((curr) =>
        curr === doseSlotKey(due.medication.id, due.schedule.id) ? null : curr
      );
    };

    if (status === 'taken' && isGlp1Injectable(due.medication)) {
      setPendingInjection({
        medication: due.medication,
        takenAt,
        noteKey: slotId,
        notes: notesVal,
      });
      return;
    }

    createEntryMutation.mutate(
      {
        medication_id: due.medication.id,
        schedule_id: due.schedule.id,
        status,
        taken_at: takenAt,
        scheduled_for: scheduledFor,
        entry_date: selectedDate,
        notes: notesVal,
      },
      { onSuccess: clearNote }
    );
  };

  const handleLogPrn = (med: MedicationDetail) => {
    const prnSched = med.schedules?.find((s) => s.schedule_type_id === 'prn');
    const schedId = prnSched?.id || med.id;
    const notesVal = logNotes[schedId]?.trim() || null;
    const takenAt =
      selectedDate === today
        ? new Date().toISOString()
        : `${selectedDate}T12:00:00.000Z`;
    const clearNote = () =>
      setLogNotes((prev) => {
        const copy = { ...prev };
        delete copy[schedId];
        return copy;
      });

    if (isGlp1Injectable(med)) {
      setPendingInjection({
        medication: med,
        takenAt,
        noteKey: schedId,
        notes: notesVal,
      });
      return;
    }

    createEntryMutation.mutate(
      {
        medication_id: med.id,
        schedule_id: prnSched?.id || null,
        status: 'prn_taken',
        taken_at: takenAt,
        entry_date: selectedDate,
        notes: notesVal,
      },
      { onSuccess: clearNote }
    );
  };

  const handleConfirmQuickLog = (site: string | null) => {
    if (!pendingInjection) return;
    const { medication, takenAt, noteKey, notes } = pendingInjection;
    logInjectionMutation.mutate(
      {
        medication_id: medication.id,
        injected_at: takenAt,
        entry_date: selectedDate,
        deduct_pen: true,
        site,
        notes,
      },
      {
        onSuccess: () => {
          setLogNotes((prev) => {
            const copy = { ...prev };
            delete copy[noteKey];
            return copy;
          });
          setNotingSlot(null);
          setPendingInjection(null);
        },
      }
    );
  };

  const handleUndoEntry = (entry: MedicationEntry) => {
    if (entry.entry_type === 'injection') {
      deleteInjectionMutation.mutate(entry.id);
    } else {
      deleteEntryMutation.mutate(entry.id);
    }
  };

  const openEditEntry = (entry: MedicationEntry) => {
    setEditingEntry(entry);
    setEditTime(utcToLocalDateTimeInput(entry.taken_at, timezone));
    setEditNotes(entry.notes ?? '');
    setEditSite(entry.site ?? 'none');
  };

  const handleSaveEditEntry = () => {
    if (!editingEntry) return;
    const notes = editNotes.trim() || null;
    const takenAtUtc = editTime
      ? localDateTimeToUtc(editTime, timezone).toISOString()
      : undefined;
    const entryDate = editTime ? editTime.substring(0, 10) : undefined;
    const onSuccess = () => setEditingEntry(null);

    if (editingEntry.entry_type === 'injection') {
      updateInjectionMutation.mutate(
        {
          id: editingEntry.id,
          body: {
            ...(takenAtUtc ? { injected_at: takenAtUtc } : {}),
            ...(entryDate ? { entry_date: entryDate } : {}),
            site: editSite === 'none' ? null : editSite,
            notes,
          },
        },
        { onSuccess }
      );
    } else {
      updateEntryMutation.mutate(
        {
          id: editingEntry.id,
          body: {
            ...(takenAtUtc ? { taken_at: takenAtUtc } : {}),
            ...(entryDate ? { entry_date: entryDate } : {}),
            notes,
          },
        },
        { onSuccess }
      );
    }
  };

  const formatEntryTime = (timestamp: string) => {
    try {
      return formatTime(timestamp);
    } catch {
      return '--:--';
    }
  };

  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference -
    (Math.min(100, Math.max(0, progressPercentage)) / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      {/* Next GLP-1 injection banner */}
      {nextGlpDue && (
        <div className="sf-card rounded-2xl border border-primary/30 bg-primary/[0.06] p-4 flex items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
              <Syringe className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-sm truncate">
                {selectedDate === today
                  ? t('medications.today.injectionDueToday', {
                      defaultValue: '{{name}} injection — due today',
                      name:
                        nextGlpDue.medication.display_name ||
                        nextGlpDue.medication.name,
                    })
                  : t('medications.today.injectionScheduled', {
                      defaultValue: '{{name}} injection — scheduled',
                      name:
                        nextGlpDue.medication.display_name ||
                        nextGlpDue.medication.name,
                    })}
              </p>
              <p className="text-xs text-muted-foreground">
                {nextGlpDue.schedule.time_of_day
                  ? t('medications.today.scheduledAt', {
                      defaultValue: 'Scheduled {{time}}',
                      time: formatTimeOfDayString(
                        nextGlpDue.schedule.time_of_day,
                        timeFormat
                      ),
                    })
                  : selectedDate === today
                    ? t('medications.today.anyTimeToday', 'Any time today')
                    : t('medications.schedule.anyTime', 'Any time')}
              </p>
            </div>
          </div>
          {!(
            entryForDue(nextGlpDue)?.status === 'taken' ||
            entryForDue(nextGlpDue)?.status === 'skipped'
          ) && (
            <Button
              size="sm"
              className="rounded-full shrink-0 px-4"
              onClick={() => handleLogScheduled(nextGlpDue, 'taken')}
              disabled={isPending}
            >
              {t('medications.today.logShot', 'Log shot')}
            </Button>
          )}
        </div>
      )}

      {/* Two-Column Editorial Schedule & Right Rail */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {/* Left Column: Time-of-Day Grouped Schedule + PRN */}
        <div className="space-y-5">
          {loadingMeds && (
            <div className="sf-card rounded-2xl border border-border/80 bg-card p-6 text-sm text-muted-foreground">
              {t('medications.today.loadingChecklist', 'Loading checklist…')}
            </div>
          )}

          {!loadingMeds && groupedSchedule.length === 0 && (
            <div className="sf-card rounded-2xl border border-dashed border-border/80 bg-card p-8 text-center">
              <span className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-xl bg-muted text-muted-foreground">
                <Pill className="h-5 w-5" />
              </span>
              <p className="text-sm font-semibold text-foreground">
                {selectedDate === today
                  ? t(
                      'medications.today.noScheduledToday',
                      'No scheduled doses for today.'
                    )
                  : t(
                      'medications.today.noScheduledDay',
                      'No scheduled doses for this day.'
                    )}
              </p>
            </div>
          )}

          {!loadingMeds &&
            groupedSchedule.map((group) => {
              const groupTaken = group.dues.filter((due) => {
                const entry = entryForDue(due);
                return (
                  entry?.status === 'taken' || entry?.status === 'prn_taken'
                );
              }).length;

              return (
                <section
                  key={group.id}
                  className="sf-card rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                      <Pill className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground tabular-nums">
                        {t(
                          'medications.today.groupTakenCount',
                          '{{taken}} of {{total}} taken',
                          { taken: groupTaken, total: group.dues.length }
                        )}
                      </p>
                      <h2 className="text-lg font-bold leading-tight tracking-tight text-foreground">
                        {group.label}
                      </h2>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {group.dues.map((due, idx) => {
                      const slotKey = doseSlotKey(
                        due.medication.id,
                        due.schedule.id
                      );
                      const entry = entryForDue(due);
                      const isTaken =
                        entry?.status === 'taken' ||
                        entry?.status === 'prn_taken';
                      const isSkipped = entry?.status === 'skipped';
                      const isSnoozed = entry?.status === 'snoozed';
                      const isLogged = isTaken || isSkipped;
                      const doseLabel = formatDoseWithTotal(
                        due.medication,
                        due.schedule
                      );
                      const mealRelation = due.schedule.with_meal
                        ? translateMealRelation(
                            due.schedule.with_meal as MedicationWithMeal
                          )
                        : null;
                      const timeText = due.schedule.time_of_day
                        ? formatTimeOfDayString(
                            due.schedule.time_of_day,
                            timeFormat
                          )
                        : t('medications.schedule.anyTime', 'Any time');
                      const showNoteInput = notingSlot === slotKey && !isLogged;

                      return (
                        <div
                          key={`${slotKey}-${idx}`}
                          className={cn(
                            'rounded-xl border px-3.5 py-3 transition-all',
                            isTaken
                              ? 'border-emerald-500/30 bg-emerald-500/[0.08]'
                              : isSkipped
                                ? 'border-border/60 bg-muted/35 opacity-75'
                                : isSnoozed
                                  ? 'border-amber-500/35 bg-amber-500/[0.08]'
                                  : 'border-border/70 bg-muted/20 hover:border-primary/35 hover:bg-muted/35'
                          )}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {/* 1-Tap Check Circle */}
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => {
                                  if (isLogged && entry) {
                                    handleUndoEntry(entry);
                                  } else {
                                    handleLogScheduled(due, 'taken');
                                  }
                                }}
                                aria-label={
                                  isLogged
                                    ? t('medications.today.undo', 'Undo')
                                    : t('medications.today.take', 'Take')
                                }
                                title={
                                  isLogged
                                    ? t('medications.today.undo', 'Undo')
                                    : t('medications.today.take', 'Take')
                                }
                                className={cn(
                                  'grid h-7 w-7 shrink-0 place-items-center rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
                                  isTaken
                                    ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                                    : isSkipped
                                      ? 'bg-muted text-muted-foreground hover:bg-muted/80'
                                      : 'border-2 border-border bg-card hover:border-emerald-500 hover:bg-emerald-500/10'
                                )}
                              >
                                {isTaken ? (
                                  <Check className="h-4 w-4 stroke-[2.5]" />
                                ) : isSkipped ? (
                                  <X className="h-3.5 w-3.5" />
                                ) : null}
                              </button>

                              {/* Name, RX/SUPP badge & dose meta */}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <MedTypeIcon
                                    typeId={due.medication.type_id}
                                    isGlp1={due.medication.is_glp1}
                                    className="h-3.5 w-3.5 shrink-0 opacity-80"
                                  />
                                  <span
                                    className={cn(
                                      'text-sm font-semibold text-foreground truncate',
                                      isLogged &&
                                        'line-through text-muted-foreground'
                                    )}
                                  >
                                    {due.medication.display_name ||
                                      due.medication.name}
                                  </span>
                                  <span
                                    className={cn(
                                      'rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0',
                                      due.medication.is_supplement
                                        ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400'
                                        : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                                    )}
                                  >
                                    {due.medication.is_supplement
                                      ? t('medications.today.suppTag', 'SUPP')
                                      : t('medications.today.rxTag', 'RX')}
                                  </span>
                                  {due.medication.is_glp1 && (
                                    <span className="rounded-md bg-primary/12 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary shrink-0">
                                      {t('medications.glp1Name', 'GLP-1')}
                                    </span>
                                  )}
                                  {isSnoozed && (
                                    <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                                      {t(
                                        'medications.today.snoozed',
                                        'Snoozed'
                                      )}
                                    </span>
                                  )}
                                  {isSkipped && (
                                    <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground shrink-0">
                                      {t(
                                        'medications.calendar.skipped',
                                        'Skipped'
                                      )}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                                  {doseLabel && <span>{doseLabel}</span>}
                                  {doseLabel && mealRelation && (
                                    <span aria-hidden>·</span>
                                  )}
                                  {mealRelation && (
                                    <span className="inline-flex items-center gap-1">
                                      {mealRelation}
                                      <Utensils className="h-3 w-3 opacity-70" />
                                    </span>
                                  )}
                                </div>
                                {isLogged && entry?.notes && (
                                  <p className="mt-1 text-xs italic text-muted-foreground">
                                    {t(
                                      'medications.today.note2',
                                      'Note: {{notes}}',
                                      { notes: entry.notes }
                                    )}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Scheduled Time + Secondary Actions Menu */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-sm font-medium tabular-nums text-muted-foreground">
                                {timeText}
                              </span>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground"
                                    aria-label={t(
                                      'medications.today.moreActions',
                                      'More dose actions'
                                    )}
                                    disabled={isPending}
                                  >
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {isLogged && entry ? (
                                    <>
                                      <DropdownMenuItem
                                        onClick={() => openEditEntry(entry)}
                                      >
                                        <Pencil className="mr-2 h-3.5 w-3.5" />
                                        {t(
                                          'medications.today.editLogged',
                                          'Edit logged dose'
                                        )}
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        className="text-destructive focus:text-destructive"
                                        onClick={() => handleUndoEntry(entry)}
                                      >
                                        <RotateCcw className="mr-2 h-3.5 w-3.5" />
                                        {t('medications.today.undo', 'Undo')}
                                      </DropdownMenuItem>
                                    </>
                                  ) : (
                                    <>
                                      <DropdownMenuItem
                                        onClick={() => setNotingSlot(slotKey)}
                                      >
                                        <Pencil className="mr-2 h-3.5 w-3.5" />
                                        {t(
                                          'medications.today.logWithNote',
                                          'Log with note'
                                        )}
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        disabled={isSnoozed}
                                        onClick={() =>
                                          handleLogScheduled(due, 'snoozed')
                                        }
                                      >
                                        <Clock className="mr-2 h-3.5 w-3.5" />
                                        {isSnoozed
                                          ? t(
                                              'medications.today.snoozed',
                                              'Snoozed'
                                            )
                                          : t(
                                              'medications.today.snooze',
                                              'Snooze'
                                            )}
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        onClick={() =>
                                          handleLogScheduled(due, 'skipped')
                                        }
                                      >
                                        <X className="mr-2 h-3.5 w-3.5" />
                                        {t('medications.today.skip', 'Skip')}
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>

                          {/* Optional inline note drawer when user chooses Log with note */}
                          {showNoteInput && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-2 pl-10">
                              <Input
                                placeholder={t(
                                  'medications.today.addNote',
                                  'Add note...'
                                )}
                                value={logNotes[due.schedule.id] || ''}
                                onChange={(e) =>
                                  setLogNotes((prev) => ({
                                    ...prev,
                                    [due.schedule.id]: e.target.value,
                                  }))
                                }
                                className="h-8 text-xs flex-1 min-w-[140px]"
                              />
                              <Button
                                type="button"
                                size="sm"
                                className="h-8 rounded-full px-3 text-xs"
                                disabled={isPending}
                                onClick={() => handleLogScheduled(due, 'taken')}
                              >
                                {t('medications.today.take', 'Take')}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 rounded-full px-3 text-xs"
                                disabled={isPending || isSnoozed}
                                onClick={() =>
                                  handleLogScheduled(due, 'snoozed')
                                }
                              >
                                {t('medications.today.snooze', 'Snooze')}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 rounded-full px-3 text-xs"
                                disabled={isPending}
                                onClick={() =>
                                  handleLogScheduled(due, 'skipped')
                                }
                              >
                                {t('medications.today.skip', 'Skip')}
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-full"
                                onClick={() => setNotingSlot(null)}
                                aria-label={t('common.cancel', 'Cancel')}
                              >
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}

          {/* As-Needed / PRN Section */}
          {!loadingMeds && prnMeds.length > 0 && (
            <section className="sf-card rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400">
                  <Pill className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                    {t('medications.today.asNeeded', 'As needed')} ·{' '}
                    {t('medications.todayMedications.prn', 'PRN')}
                  </p>
                  <h2 className="text-lg font-bold leading-tight tracking-tight text-foreground">
                    {t('medications.today.takeWhenNeeded', 'Take when needed')}
                  </h2>
                </div>
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {prnMeds.map((med) => {
                  const prnSched = med.schedules?.find(
                    (s) => s.schedule_type_id === 'prn'
                  );
                  const schedId = prnSched?.id || med.id;
                  return (
                    <div
                      key={med.id}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-border/70 bg-muted/20 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <MedTypeIcon
                              typeId={med.type_id}
                              isGlp1={med.is_glp1}
                              className="h-3.5 w-3.5 shrink-0 opacity-80"
                            />
                            <p className="truncate text-sm font-semibold text-foreground">
                              {med.display_name || med.name}
                            </p>
                            <span
                              className={cn(
                                'rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0',
                                med.is_supplement
                                  ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400'
                                  : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                              )}
                            >
                              {med.is_supplement
                                ? t('medications.today.suppTag', 'SUPP')
                                : t('medications.today.rxTag', 'RX')}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {formatDoseWithTotal(med) ?? med.type_id}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 rounded-full px-3 text-xs font-semibold shrink-0 bg-card hover:bg-primary hover:text-primary-foreground hover:border-primary"
                          onClick={() => handleLogPrn(med)}
                          disabled={isPending}
                        >
                          <Plus className="h-3.5 w-3.5 mr-1" />
                          {t('medications.today.logIntake', 'Log Intake')}
                        </Button>
                      </div>
                      <Input
                        placeholder={t(
                          'medications.today.addNote',
                          'Add note...'
                        )}
                        value={logNotes[schedId] || ''}
                        onChange={(e) =>
                          setLogNotes((prev) => ({
                            ...prev,
                            [schedId]: e.target.value,
                          }))
                        }
                        className="h-8 text-xs bg-background/80"
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* GLP-1 Daily Check-In */}
          {hasGlpMed &&
            (canViewGlpCheckIn ? (
              <GlpDailyCheckIn selectedDate={selectedDate} />
            ) : (
              <Card className="border-amber-500/30 bg-amber-500/[0.08]">
                <CardContent className="flex items-start gap-3 py-4">
                  <span className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                  </span>
                  <div className="space-y-0.5 text-sm">
                    <p className="font-semibold">
                      {t(
                        'medications.checkin.noAccessTitle',
                        'GLP-1 daily check-in needs check-in access'
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t('medications.checkin.noAccessBody', {
                        defaultValue:
                          'Ask {{name}} to share Check-in access to track hunger, food noise, fullness and energy here.',
                        name: activeUserName || 'this profile',
                      })}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}

          {/* Monthly Calendar below schedule on desktop */}
          <MedicationLogCalendar
            medications={meds}
            selectedDate={selectedDate}
            onSelectDate={onSelectDate}
            subtype={subtype}
          />
        </div>

        {/* Right Rail: Adherence Donut + 14d Grid, Refill Soon, Cabinet Overview, Logged Today */}
        <div className="space-y-4">
          {/* Card 1: THIS DAY / Adherence */}
          <section className="sf-card rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
              {selectedDate === today
                ? t('medications.today.thisDayEyebrow', 'This day')
                : t('medications.today.selectedDayEyebrow', 'Selected day')}
            </p>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                {t('medications.today.adherenceShort', 'Adherence')}
              </h2>
              {adherence14.streak > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                  <Flame className="h-3 w-3" />
                  {t('medications.today.streak', '{{count}}-day streak', {
                    count: adherence14.streak,
                  })}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-center gap-5">
              <div className="relative h-24 w-24 shrink-0">
                <svg viewBox="0 0 84 84" className="h-24 w-24 -rotate-90">
                  <circle
                    cx="42"
                    cy="42"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-muted/60"
                  />
                  <circle
                    cx="42"
                    cy="42"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                    className="text-emerald-600 dark:text-emerald-500 transition-[stroke-dashoffset] duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xl font-bold tabular-nums text-foreground">
                    {progressPercentage}%
                  </span>
                </div>
              </div>

              <div className="min-w-0 space-y-2">
                <div>
                  <p className="text-xs text-muted-foreground">
                    {t('medications.today.takenLabel', 'Taken')}
                  </p>
                  <p className="text-xl font-bold leading-tight tabular-nums text-foreground">
                    {completedDosesCount}/{dueDoses.length}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t('medications.today.avg14DayLabel', '14-day average')}
                    </p>
                    <p
                      className={cn(
                        'text-lg font-bold leading-tight tabular-nums',
                        adherenceTier(adherence14.pct) === 'good'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : adherenceTier(adherence14.pct) === 'fair'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                      )}
                    >
                      {adherence14.pct}%
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {t('medications.today.perfectDays', 'Perfect days (14d)')}
                    </p>
                    <p className="inline-flex items-center gap-1 text-lg font-bold leading-tight tabular-nums text-foreground">
                      <Trophy className="h-3.5 w-3.5 text-amber-500" />
                      {adherence14.perfectDays}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 14-day capsule grid (2 rows x 7 days) */}
            <div className="mt-4 grid grid-cols-7 gap-1.5">
              {adherence14.days.map((d) => {
                const { level } = adherenceBar(d);
                const noScheduled = d.due === 0;
                const hasPrn = d.prnTaken > 0;
                const pillColor = {
                  idle: 'bg-muted',
                  full: 'bg-emerald-600 dark:bg-emerald-500',
                  partial: 'bg-amber-400/85 dark:bg-amber-500/80',
                  low: 'bg-orange-400/85 dark:bg-orange-500/80',
                  missed: 'bg-rose-400/85 dark:bg-rose-500/80',
                }[level];

                const tooltip = noScheduled
                  ? hasPrn
                    ? `${d.date}: ${d.prnTaken} PRN`
                    : `${d.date}: no doses`
                  : `${d.date}: ${d.taken}/${d.due} taken${d.prnTaken > 0 ? ` + ${d.prnTaken} PRN` : ''}`;

                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => onSelectDate(d.date)}
                    title={tooltip}
                    aria-label={tooltip}
                    className={cn(
                      'h-5 rounded-full transition-all hover:opacity-85',
                      pillColor,
                      level === 'idle' && 'opacity-50',
                      d.date === selectedDate &&
                        'ring-2 ring-foreground/50 ring-offset-2 ring-offset-card'
                    )}
                  />
                );
              })}
            </div>
          </section>

          {/* Card 2: RUNNING LOW / Refill soon */}
          {lowStockItems.length > 0 && (
            <section className="sf-card rounded-2xl border border-rose-500/30 bg-card p-5 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                    {t('medications.today.runningLowEyebrow', 'Running low')}
                  </p>
                  <h2 className="text-base font-bold leading-tight tracking-tight text-foreground">
                    {t('medications.today.refillSoonTitle', 'Refill soon')}
                  </h2>
                </div>
              </div>

              <div className="mt-3.5 divide-y divide-border/60">
                {lowStockItems.map(({ med, status }) => {
                  const statusText =
                    status?.level === 'out'
                      ? t('medications.today.outOfStockShort', 'Out')
                      : status?.daysLeft != null
                        ? t(
                            'medications.today.daysLeftShort',
                            '{{count}} days left',
                            { count: status.daysLeft }
                          )
                        : t(
                            'medications.today.remainingShort',
                            '{{count}} left',
                            { count: status?.remaining ?? 0 }
                          );

                  return (
                    <button
                      key={med.id}
                      type="button"
                      onClick={() => onOpenCabinetItem?.(med.id)}
                      className="flex w-full items-center justify-between gap-2 py-2 text-left text-sm transition-colors hover:text-primary"
                    >
                      <span className="truncate font-medium text-foreground">
                        {med.display_name || med.name}
                      </span>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                        {statusText}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Card 3: Cabinet Quick Glance */}
          {cabinetStockList.length > 0 && (
            <section className="sf-card rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                  <Pill className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                    {t(
                      'medications.today.cabinetItemsEyebrow',
                      '{{count}} items · tap for history',
                      { count: cabinetStockList.length }
                    )}
                  </p>
                  <h2 className="text-base font-bold leading-tight tracking-tight text-foreground">
                    {t('medications.tabs.cabinet', 'Cabinet')}
                  </h2>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {cabinetStockList.slice(0, 8).map(({ med, status }) => {
                  const strength =
                    formatStrengthPerUnit(med) || formatDoseWithTotal(med);
                  const isLow =
                    status?.level === 'low' || status?.level === 'out';
                  const barPct = status
                    ? status.level === 'out'
                      ? 4
                      : status.daysLeft != null
                        ? Math.min(
                            100,
                            Math.max(
                              10,
                              Math.round((status.daysLeft / 60) * 100)
                            )
                          )
                        : Math.min(
                            100,
                            Math.max(
                              12,
                              Math.round((status.remaining / 90) * 100)
                            )
                          )
                    : null;

                  return (
                    <button
                      key={med.id}
                      type="button"
                      onClick={() => onOpenCabinetItem?.(med.id)}
                      className="group block w-full text-left"
                    >
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="truncate">
                          <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                            {med.display_name || med.name}
                          </span>
                          {strength && (
                            <span className="ml-1.5 text-muted-foreground">
                              {strength}
                            </span>
                          )}
                        </span>
                        <span
                          className={cn(
                            'shrink-0 tabular-nums text-[11px]',
                            isLow
                              ? 'font-semibold text-rose-600 dark:text-rose-400'
                              : 'text-muted-foreground'
                          )}
                        >
                          {status
                            ? t(
                                'medications.today.remainingShort',
                                '{{count}} left',
                                { count: status.remaining }
                              )
                            : med.schedules && med.schedules.length > 0
                              ? formatAllSchedulesSummary(
                                  med.schedules,
                                  timeFormat
                                )
                              : t('medications.todayMedications.prn', 'PRN')}
                        </span>
                      </div>
                      {barPct !== null && (
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all',
                              isLow
                                ? 'bg-rose-500'
                                : 'bg-amber-500/85 dark:bg-amber-400/85'
                            )}
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      )}
                    </button>
                  );
                })}

                {cabinetStockList.length > 8 && onOpenCabinetItem && (
                  <button
                    type="button"
                    onClick={() => {
                      const first = cabinetStockList[0];
                      if (first) onOpenCabinetItem(first.med.id);
                    }}
                    className="pt-1 text-xs font-semibold text-primary hover:underline"
                  >
                    {t(
                      'medications.today.viewAllCabinet',
                      'View all in Cabinet'
                    )}
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Card 4: Logged Today Activity */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                {t('medications.today.loggedActivity', 'Logged today')}
              </CardTitle>
              <CardDescription className="text-xs">
                {t(
                  'medications.today.loggedActivityDescription',
                  "Everything you've taken or skipped on this date."
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {loadingEntries && (
                <p className="text-xs text-muted-foreground">
                  {t('medications.today.loadingHistory', 'Loading history…')}
                </p>
              )}
              {!loadingEntries && entries.length === 0 && (
                <div className="rounded-xl border border-dashed border-border/70 py-6 text-center text-xs text-muted-foreground">
                  {t(
                    'medications.today.noIntake',
                    'No entries logged yet today.'
                  )}
                </div>
              )}
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/20 p-2.5 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MedTypeIcon
                      typeId={
                        meds.find((m) => m.id === entry.medication_id)?.type_id
                      }
                      isGlp1={
                        meds.find((m) => m.id === entry.medication_id)?.is_glp1
                      }
                      className="h-4 w-4 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-xs text-foreground truncate">
                        {entry.med_name_snapshot}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
                        <span className="tabular-nums font-medium">
                          {formatEntryTime(entry.taken_at)}
                        </span>
                        <span>·</span>
                        <Badge
                          variant="secondary"
                          className={cn(
                            'text-[10px] px-1.5 py-0 border-none font-semibold',
                            entry.status === 'taken'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : entry.status === 'prn_taken'
                                ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                : entry.status === 'snoozed'
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  : 'bg-muted text-muted-foreground'
                          )}
                        >
                          {entry.status === 'taken'
                            ? t('medications.today.taken', 'Taken')
                            : entry.status === 'prn_taken'
                              ? t('medications.today.prnTaken', 'PRN Taken')
                              : entry.status === 'snoozed'
                                ? t('medications.today.snoozed', 'Snoozed')
                                : t('medications.calendar.skipped', 'Skipped')}
                        </Badge>
                      </div>
                      {entry.notes && (
                        <p className="text-[11px] text-muted-foreground italic mt-1 break-words">
                          {t('medications.today.note2', 'Note: {{notes}}', {
                            notes: entry.notes,
                          })}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-full text-muted-foreground"
                      onClick={() => openEditEntry(entry)}
                      disabled={isPending}
                      aria-label={t(
                        'medications.today.editEntryTime',
                        'Edit entry time'
                      )}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleUndoEntry(entry)}
                      disabled={isPending}
                      aria-label={t(
                        'medications.today.removeEntry',
                        'Remove entry'
                      )}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Compact site prompt for GLP-1 injectables logged from this tab */}
      {pendingInjection && (
        <Glp1QuickLogDialog
          med={pendingInjection.medication}
          onConfirm={handleConfirmQuickLog}
          onClose={() => setPendingInjection(null)}
          isPending={logInjectionMutation.isPending}
        />
      )}

      {/* Edit logged dose time/notes */}
      <Dialog
        open={!!editingEntry}
        onOpenChange={(open) => !open && setEditingEntry(null)}
      >
        <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {t('medications.today.editLogged', 'Edit logged dose')}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {editingEntry?.med_name_snapshot && (
              <p className="text-sm font-semibold">
                {editingEntry.med_name_snapshot}
              </p>
            )}
            <div className="space-y-1">
              <Label
                id="medication-taken-at-label"
                className="text-xs text-muted-foreground"
              >
                {t('medications.today.takenAt', 'Taken at')}
              </Label>
              <DateTimeInput
                aria-labelledby="medication-taken-at-label"
                value={editTime}
                onChange={setEditTime}
              />
            </div>
            {editingEntry?.entry_type === 'injection' && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  {t('medications.glp1.injectionSite', 'Injection site')}
                </Label>
                <Select value={editSite} onValueChange={setEditSite}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {INJECTION_SITES.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {t('medications.sites.label.' + s.id, s.label)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                {t('medications.glp1.notes', 'Notes')}
              </Label>
              <Input
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              className="rounded-full"
              onClick={() => setEditingEntry(null)}
            >
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button
              className="rounded-full"
              onClick={handleSaveEditEntry}
              disabled={isPending}
            >
              {isPending
                ? t('common.saving', 'Saving...')
                : t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
