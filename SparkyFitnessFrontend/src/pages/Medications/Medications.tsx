import { useState, useMemo } from 'react';
import { useOnChange } from '@/hooks/useOnChange';
import { Trans, useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import DayNavigator from '@/components/DayNavigator';
import {
  Package,
  Trash2,
  Activity,
  Star,
  Clock,
  Pencil,
  Info,
  Pill,
  Syringe,
  Plus,
  Search,
} from 'lucide-react';
import {
  todayInZone,
  addDays,
  getDueDosesForDate,
  formatDoseWithTotal,
  formatStrengthPerUnit,
  getStockStatus,
  isStockTrackable,
  filterEntriesBySubtype,
  filterMedsBySubtype,
  type MedSubtype,
} from '@workspace/shared';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  useMedications,
  useDeleteMedicationMutation,
  useMedicationEntries,
} from '@/hooks/useMedications';
import { useSymptomEntries } from '@/hooks/useSymptoms';
import { useWebFeatures } from '@/hooks/Settings/useWebFeatures';
import { FeatureRoute } from '@/components/FeatureRoute';
import { usePreferences } from '@/contexts/PreferencesContext';
import type { MedicationDetail } from '@/types/medications';
import Glp1Coach from './Glp1Coach';
import AddMedicationDialog, { MedTypeIcon } from './AddMedicationDialog';
import {
  countMedicationNutrients,
  formatAllSchedulesSummary,
} from './medicationUtils';
import ScheduleManager from './ScheduleManager';
import TodayMedications from './TodayMedications';
import SymptomsHub from '../Symptoms/SymptomsHub';
import MedicationDisclaimer from './MedicationDisclaimer';
import StockBadge from './StockBadge';
import StockCard from './StockCard';
import { Input } from '@/components/ui/input';
import { PageHeader, SectionHeader } from '@/components/PageHeader';
import {
  PILL_TAB_RAIL_CLASS,
  pillTabClass,
  secondaryChipClass,
} from '@/components/pageHeaderStyles';
import { cn } from '@/lib/utils';

export default function Medications() {
  const { t } = useTranslation();
  // The Symptoms tab is an entry point to Symptoms (Settings > Features): it
  // leaves while that is off for the owner, and stays while the choices load
  // and for someone acting on the owner's behalf.
  const { isShown } = useWebFeatures();
  const showSymptomsTab = isShown('symptoms');
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [activeTab, setActiveTab] = useState<'today' | 'cabinet' | 'symptoms'>(
    'today'
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cabinetSearch, setCabinetSearch] = useState('');

  // `All | Meds | Supplements` view filter. Persisted so it survives navigation, and it
  // filters the shared meds list rather than fetching a separate one — the whole point of
  // the middle-path approach (one page, one data source, one adherence engine).
  const [subtype, setSubtype] = useState<MedSubtype>(() => {
    // Validate rather than blind-cast: an unrecognised stored value would otherwise fall
    // through to the "meds" branch with no segmented button highlighted.
    const stored = localStorage.getItem('medications.subtypeFilter');
    return stored === 'meds' || stored === 'supplements' || stored === 'all'
      ? stored
      : 'all';
  });
  const setSubtypeFilter = (next: MedSubtype) => {
    setSubtype(next);
    localStorage.setItem('medications.subtypeFilter', next);
  };

  const [searchParams, setSearchParams] = useSearchParams();
  const dateParam = searchParams.get('date');

  const preferencesContext = usePreferences();
  const timezone =
    preferencesContext?.timezone ||
    Intl.DateTimeFormat().resolvedOptions().timeZone;
  const timeFormat = preferencesContext?.timeFormat ?? 'h:mm A';
  const today = todayInZone(timezone);

  const [selectedDate, setSelectedDate] = useState<string>(
    () => dateParam || today
  );

  useOnChange([dateParam, today, selectedDate], () => {
    const targetDate = dateParam || today;
    if (targetDate !== selectedDate) {
      setSelectedDate(targetDate);
    }
  });

  const thirtyDaysAgo = useMemo(
    () => addDays(selectedDate, -30),
    [selectedDate]
  );

  // Queries
  const { data: meds = [], isLoading: loadingMeds } = useMedications({
    activeOnly: false,
  });

  // Also check if any symptom entries exist — either meds or symptoms means
  // the user has already accepted the disclaimer. This counts them whatever
  // the Symptoms switch says: it hides screens only, so turning it off must
  // not bring the disclaimer back.
  const { data: anySymptoms = [], isLoading: loadingSymptoms } =
    useSymptomEntries();

  const { data: entries = [], isLoading: loadingEntries } =
    useMedicationEntries({
      fromDate: selectedDate,
      toDate: selectedDate,
    });

  const { data: recentEntries = [] } = useMedicationEntries({
    fromDate: thirtyDaysAgo,
    toDate: selectedDate,
  });

  // The filtered list feeding both the Log view and the Cabinet list. Because
  // TodayMedications derives its dose list AND the adherence overview from this prop,
  // filtering here makes the adherence numbers respect the filter for free.
  const visibleMeds = useMemo(
    () => filterMedsBySubtype(meds as MedicationDetail[], subtype),
    [meds, subtype]
  );

  // "Scheduled today" KPI honours the same subtype filter as the Cabinet list + tiles.
  const dueTodayCount = useMemo(() => {
    return getDueDosesForDate(visibleMeds, selectedDate, timezone).length;
  }, [visibleMeds, selectedDate, timezone]);

  // Logged entries belong to a medication, so the Today log has to respect the same filter
  // as the dose list above it — otherwise "Supplements" still lists medication doses (with a
  // broken icon lookup) and the counts disagree with what's shown.
  //
  // "All" must NOT filter, though: an entry whose medication has since been deleted has no
  // match in `meds`, so filtering by id would silently drop that history from the one view
  // that is supposed to show everything.
  const visibleMedIds = useMemo(
    () => new Set(visibleMeds.map((m) => m.id)),
    [visibleMeds]
  );
  const visibleEntries = useMemo(
    () => filterEntriesBySubtype(entries, visibleMedIds, subtype),
    [entries, visibleMedIds, subtype]
  );
  const visibleRecentEntries = useMemo(
    () => filterEntriesBySubtype(recentEntries, visibleMedIds, subtype),
    [recentEntries, visibleMedIds, subtype]
  );

  // Supplement-only users land on the Supplements view — but only as a one-time soft
  // default that never overrides a filter the user has already chosen and saved.
  const [autoDefaulted, setAutoDefaulted] = useState(false);
  const supplementsOnly =
    !loadingMeds && meds.length > 0 && meds.every((m) => m.is_supplement);
  useOnChange([autoDefaulted, loadingMeds, supplementsOnly], () => {
    if (autoDefaulted || loadingMeds) return;
    setAutoDefaulted(true);
    if (
      localStorage.getItem('medications.subtypeFilter') === null &&
      supplementsOnly
    ) {
      setSubtype('supplements');
    }
  });

  // Mutations
  const removeMedMutation = useDeleteMedicationMutation();

  const handleDeleteMed = (id: string) =>
    removeMedMutation.mutate(id, { onSuccess: () => setSelectedId(null) });

  // Resolve the detail pane from the FILTERED list, auto-selecting the first item
  // when none is explicitly selected so Cabinet never opens to an empty void.
  const filteredCabinetMeds = useMemo(() => {
    const q = cabinetSearch.trim().toLowerCase();
    if (!q) return visibleMeds;
    return visibleMeds.filter((m) =>
      [m.display_name, m.name, m.prescriber, m.reason_text]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [visibleMeds, cabinetSearch]);

  const selected =
    filteredCabinetMeds.find((m) => m.id === selectedId) ??
    filteredCabinetMeds[0] ??
    null;

  // If no medications AND no symptom entries exist (and user hasn't accepted
  // this session), show the disclaimer gate — similar to CycleOnboarding.
  // Having any existing medication OR symptom entry means they accepted previously.
  const hasExistingData = meds.length > 0 || anySymptoms.length > 0;
  const stillLoading = loadingMeds || loadingSymptoms;

  if (!stillLoading && !hasExistingData && !disclaimerAccepted) {
    return (
      <MedicationDisclaimer onAccept={() => setDisclaimerAccepted(true)} />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('nav.medications', 'Medications')}
        title={
          activeTab === 'cabinet'
            ? t('medications.tabs.cabinet', 'Cabinet')
            : activeTab === 'symptoms'
              ? t('medications.tabs.symptoms', 'Symptoms')
              : t('medications.today.scheduleTitle', 'Your schedule')
        }
        description={
          activeTab === 'cabinet'
            ? t(
                'medications.cabinet.subtitle',
                'Manage prescriptions, supplements, refill stock, and schedule rules.'
              )
            : activeTab === 'symptoms'
              ? t(
                  'medications.symptoms.subtitle',
                  'Log symptoms and episodes alongside your medication history.'
                )
              : t(
                  'medications.today.scheduleSubtitle',
                  "Tap a dose when you've taken it. Supplements live here too."
                )
        }
        actions={
          <div className="flex items-center gap-2">
            <AddMedicationDialog
              trigger={
                <Button
                  size="sm"
                  className="rounded-full h-8 sm:h-9 gap-1.5 px-3 sm:px-4"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="text-xs font-semibold">
                    {t('medications.cabinet.addMed', 'Add medication')}
                  </span>
                </Button>
              }
            />
            <AddMedicationDialog
              defaultIsSupplement
              trigger={
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full h-8 sm:h-9 gap-1.5 px-3 sm:px-3.5 bg-card"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="text-xs font-semibold">
                    {t('medications.cabinet.addSupplement', 'Add supplement')}
                  </span>
                </Button>
              }
            />
          </div>
        }
      />

      {/* Compact Navigation, Subtype Filter & Date Row */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className={PILL_TAB_RAIL_CLASS}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveTab('today')}
            className={pillTabClass(activeTab === 'today')}
          >
            <Clock
              className={cn(
                'w-4 h-4',
                activeTab === 'today' ? 'text-primary' : 'text-muted-foreground'
              )}
            />
            <span>{t('medications.tabs.log', 'Log')}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveTab('cabinet')}
            className={pillTabClass(activeTab === 'cabinet')}
          >
            <Package
              className={cn(
                'w-4 h-4',
                activeTab === 'cabinet'
                  ? 'text-primary'
                  : 'text-muted-foreground'
              )}
            />
            <span>{t('medications.tabs.cabinet', 'Cabinet')}</span>
          </Button>
          {showSymptomsTab && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActiveTab('symptoms')}
              className={pillTabClass(activeTab === 'symptoms')}
            >
              <Activity
                className={cn(
                  'w-4 h-4',
                  activeTab === 'symptoms'
                    ? 'text-primary'
                    : 'text-muted-foreground'
                )}
              />
              <span>{t('medications.tabs.symptoms', 'Symptoms')}</span>
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Subtype filter — Symptoms has no meds list, so the filter is hidden there. */}
          {activeTab !== 'symptoms' && (
            <div className="flex items-center gap-1">
              {(
                [
                  ['all', t('medications.subtype.all', 'All')],
                  ['meds', t('medications.subtype.meds', 'Meds')],
                  [
                    'supplements',
                    t('medications.subtype.supplements', 'Supplements'),
                  ],
                ] as [MedSubtype, string][]
              ).map(([value, label]) => (
                <Button
                  key={value}
                  variant="ghost"
                  size="sm"
                  onClick={() => setSubtypeFilter(value)}
                  className={cn(
                    secondaryChipClass(subtype === value),
                    'h-7 px-2.5 text-[11px] sm:h-8 sm:px-3.5 sm:text-xs'
                  )}
                >
                  <span>{label}</span>
                </Button>
              ))}
            </div>
          )}

          <DayNavigator
            selectedDate={selectedDate}
            onDateChange={(d) => setSearchParams({ date: d })}
            className="grid-cols-none flex items-center justify-end gap-1.5 mb-0"
          />
        </div>
      </div>

      {activeTab === 'today' && (
        <TodayMedications
          selectedDate={selectedDate}
          today={today}
          meds={visibleMeds}
          entries={visibleEntries}
          recentEntries={visibleRecentEntries}
          loadingMeds={loadingMeds}
          loadingEntries={loadingEntries}
          subtype={subtype}
          onSelectDate={(d) => setSearchParams({ date: d })}
          onOpenCabinetItem={(id) => {
            setSelectedId(id);
            setActiveTab('cabinet');
          }}
        />
      )}

      {activeTab === 'cabinet' && (
        <div className="space-y-6">
          {/* KPI tiles (real counts only — no cost) */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {[
              {
                eyebrow: t('medications.cabinet.activeEyebrow', 'Active'),
                label: t('medications.cabinet.activeScripts', 'Active scripts'),
                value: visibleMeds.filter((m) => m.is_active).length,
                Icon: Pill,
                tone: 'bg-rose-500/12 text-rose-500',
              },
              {
                eyebrow: t('medications.cabinet.glp1Eyebrow', 'Injectable'),
                label: t('medications.cabinet.glp1Meds', 'GLP-1 meds'),
                value: visibleMeds.filter((m) => m.is_active && m.is_glp1)
                  .length,
                Icon: Syringe,
                tone: 'bg-sky-500/12 text-sky-500',
              },
              {
                eyebrow: t('medications.cabinet.todayEyebrow', 'Schedule'),
                label: t(
                  'medications.cabinet.scheduledToday',
                  'Scheduled today'
                ),
                value: dueTodayCount,
                Icon: Clock,
                tone: 'bg-amber-500/12 text-amber-500',
              },
              {
                eyebrow: t('medications.cabinet.cabinetEyebrow', 'Cabinet'),
                label: t('medications.cabinet.totalMeds', 'Total items'),
                value: visibleMeds.length,
                Icon: Package,
                tone: 'bg-primary/12 text-primary',
              },
            ].map((kpi) => (
              <Card key={kpi.label}>
                <CardContent className="flex items-center gap-3.5 p-4">
                  <div
                    className={cn(
                      'grid h-10 w-10 shrink-0 place-items-center rounded-xl',
                      kpi.tone
                    )}
                  >
                    <kpi.Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                      {kpi.eyebrow}
                    </p>
                    <p className="mt-0.5 text-2xl font-bold leading-none tabular-nums text-foreground">
                      {kpi.value}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {kpi.label}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
            {/* Medications List */}
            <Card>
              <CardContent className="p-4 sm:p-5 space-y-4">
                <SectionHeader
                  icon={Package}
                  tone="primary"
                  eyebrow={t(
                    'medications.cabinet.listEyebrow',
                    '{{count}} items',
                    { count: visibleMeds.length }
                  )}
                  title={t('medications.tabs.cabinet', 'Cabinet')}
                />

                {visibleMeds.length > 5 && (
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={cabinetSearch}
                      onChange={(e) => setCabinetSearch(e.target.value)}
                      placeholder={t(
                        'medications.cabinet.searchPlaceholder',
                        'Filter cabinet...'
                      )}
                      className="h-9 rounded-full bg-muted/30 pl-9 text-sm"
                    />
                  </div>
                )}

                {filteredCabinetMeds.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 p-6 text-center text-sm text-muted-foreground">
                    {visibleMeds.length > 0
                      ? t(
                          'medications.cabinet.noMatches',
                          'No matching items in your cabinet.'
                        )
                      : subtype === 'supplements'
                        ? t(
                            'medications.cabinet.emptySupplements',
                            'No supplements yet. Add your first one to get started.'
                          )
                        : subtype === 'meds'
                          ? t(
                              'medications.cabinet.emptyMeds',
                              'No medications yet. Add your first one to get started.'
                            )
                          : t(
                              'medications.cabinet.empty',
                              'No medications yet. Add your first one to get started.'
                            )}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[680px] overflow-y-auto pr-0.5">
                    {filteredCabinetMeds.map((med) => {
                      const isSelected = selected?.id === med.id;
                      const stockStatus = getStockStatus(med, today, timezone);
                      const stockPct =
                        stockStatus?.daysLeft != null
                          ? Math.min(
                              100,
                              Math.max(
                                8,
                                Math.round((stockStatus.daysLeft / 60) * 100)
                              )
                            )
                          : null;

                      return (
                        <button
                          key={med.id}
                          type="button"
                          onClick={() => setSelectedId(med.id)}
                          aria-pressed={isSelected}
                          className={cn(
                            'w-full rounded-xl border px-3.5 py-3 text-left transition-all',
                            isSelected
                              ? 'border-primary/45 bg-primary/[0.08] shadow-xs'
                              : 'border-border/60 bg-muted/20 hover:border-primary/30 hover:bg-muted/35'
                          )}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-background/80 border border-border/60">
                                <MedTypeIcon
                                  typeId={med.type_id}
                                  isGlp1={med.is_glp1}
                                  className="h-4 w-4 shrink-0"
                                />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-semibold text-sm text-foreground truncate">
                                    {med.display_name || med.name}
                                  </span>
                                  <span
                                    className={cn(
                                      'inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider',
                                      med.is_supplement
                                        ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400'
                                        : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                                    )}
                                  >
                                    {med.is_supplement
                                      ? t('medications.badge.supp', 'SUPP')
                                      : t('medications.badge.rx', 'RX')}
                                  </span>
                                  {!med.is_active && (
                                    <Badge
                                      variant="secondary"
                                      className="h-4 px-1.5 text-[9px]"
                                    >
                                      {t(
                                        'medications.common.inactive',
                                        'Inactive'
                                      )}
                                    </Badge>
                                  )}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                                  <span>
                                    {formatDoseWithTotal(med) ?? med.type_id}
                                  </span>
                                  {med.schedules &&
                                    med.schedules.length > 0 && (
                                      <>
                                        <span>·</span>
                                        <span className="line-clamp-1">
                                          {formatAllSchedulesSummary(
                                            med.schedules,
                                            timeFormat
                                          )}
                                        </span>
                                      </>
                                    )}
                                  {med.prescriber && (
                                    <>
                                      <span>·</span>
                                      <span className="truncate">
                                        {t(
                                          'medications.cabinet.drPrescriber',
                                          'Dr. {{prescriber}}',
                                          { prescriber: med.prescriber }
                                        )}
                                      </span>
                                    </>
                                  )}
                                </div>
                                {stockStatus && stockPct !== null && (
                                  <div className="mt-2 flex items-center gap-2">
                                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                      <div
                                        className={cn(
                                          'h-full rounded-full transition-all',
                                          stockStatus.level === 'out' ||
                                            stockStatus.level === 'low'
                                            ? 'bg-rose-500'
                                            : 'bg-amber-500'
                                        )}
                                        style={{ width: `${stockPct}%` }}
                                      />
                                    </div>
                                    <span className="text-[10px] font-medium tabular-nums text-muted-foreground">
                                      {stockStatus.daysLeft}d
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <StockBadge level={stockStatus?.level ?? 'ok'} />
                              {med.source_id && (
                                <Badge
                                  variant="outline"
                                  className="text-[9px] px-1.5 py-0"
                                  title={t(
                                    'medications.common.appleHealthHint',
                                    'Imported from Apple Health. Changes here do not update Apple Health.'
                                  )}
                                >
                                  {t(
                                    'medications.common.appleHealth',
                                    'Apple Health'
                                  )}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Selected Medication Details */}
            <div className="min-w-0">
              {!selected ? (
                <Card className="border-dashed flex flex-col items-center justify-center p-10 text-center text-muted-foreground">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-muted/60 mb-3">
                    <Info className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-sm font-semibold text-foreground">
                    {t(
                      'medications.noSelection.title',
                      'No medication selected'
                    )}
                  </CardTitle>
                  <CardDescription className="max-w-[260px] mt-1 text-xs">
                    {t(
                      'medications.noSelection.description',
                      'Select a medication from the list to view schedules, notes, and GLP-1 coaching tools.'
                    )}
                  </CardDescription>
                </Card>
              ) : (
                <div className="space-y-5">
                  <Card>
                    <CardContent className="p-5 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/12 border border-primary/15">
                            <MedTypeIcon
                              typeId={selected.type_id}
                              isGlp1={selected.is_glp1}
                              className="h-5 w-5"
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                                {selected.is_supplement
                                  ? t(
                                      'medications.cabinet.supplementEyebrow',
                                      'Supplement'
                                    )
                                  : t(
                                      'medications.cabinet.prescriptionEyebrow',
                                      'Medication'
                                    )}
                              </span>
                              {selected.is_glp1 && (
                                <Badge className="rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20 border-none text-[10px] px-2 py-0">
                                  {t('medications.glp1Name', 'GLP-1')}
                                </Badge>
                              )}
                              {selected.is_supplement &&
                                countMedicationNutrients(selected.nutrients) >
                                  0 && (
                                  <Badge
                                    variant="secondary"
                                    className="rounded-full text-[10px] px-2 py-0"
                                  >
                                    {t('medications.cabinet.nutrientCount', {
                                      defaultValue: '{{count}} nutrient',
                                      defaultValue_other: '{{count}} nutrients',
                                      count: countMedicationNutrients(
                                        selected.nutrients
                                      ),
                                    })}
                                  </Badge>
                                )}
                              {!selected.is_active && (
                                <Badge
                                  variant="secondary"
                                  className="rounded-full text-[10px] px-2 py-0"
                                >
                                  {t('medications.common.inactive', 'Inactive')}
                                </Badge>
                              )}
                            </div>
                            <h3 className="mt-0.5 text-xl font-bold tracking-tight text-foreground break-words">
                              {selected.display_name || selected.name}
                            </h3>
                            <p className="mt-0.5 text-sm text-muted-foreground">
                              {[
                                formatDoseWithTotal(selected),
                                formatStrengthPerUnit(selected),
                              ]
                                .filter(Boolean)
                                .join(' · ') || selected.type_id}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <AddMedicationDialog
                            key={selected.id}
                            editMed={selected}
                            trigger={
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 rounded-full px-3 text-xs gap-1.5"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>{t('common.edit', 'Edit')}</span>
                              </Button>
                            }
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteMed(selected.id)}
                            disabled={removeMedMutation.isPending}
                            aria-label={t('common.delete', 'Delete')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Metadata grid */}
                      {(selected.prescriber ||
                        selected.pharmacy ||
                        selected.rx_number ||
                        selected.effectiveness_rating != null) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          {selected.prescriber && (
                            <div className="rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5">
                              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                                {t(
                                  'medications.cabinet.prescriberDetail',
                                  'Prescriber'
                                )}
                              </p>
                              <p className="mt-1 text-sm font-semibold text-foreground truncate">
                                {selected.prescriber}
                              </p>
                            </div>
                          )}
                          {selected.pharmacy && (
                            <div className="rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5">
                              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                                {t(
                                  'medications.cabinet.pharmacyDetail',
                                  'Pharmacy'
                                )}
                              </p>
                              <p className="mt-1 text-sm font-semibold text-foreground truncate">
                                {selected.pharmacy}
                              </p>
                            </div>
                          )}
                          {selected.rx_number && (
                            <div className="rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5">
                              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                                {t(
                                  'medications.cabinet.rxNumberDetail',
                                  'Rx Number'
                                )}
                              </p>
                              <p className="mt-1 text-sm font-semibold tabular-nums text-foreground truncate">
                                {selected.rx_number}
                              </p>
                            </div>
                          )}
                          {selected.effectiveness_rating != null && (
                            <div className="rounded-xl border border-border/60 bg-muted/25 px-3.5 py-2.5">
                              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                                {t(
                                  'medications.cabinet.effectivenessDetail',
                                  'Effectiveness'
                                )}
                              </p>
                              <div className="mt-1 flex items-center gap-1">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`h-4 w-4 ${
                                      i < (selected.effectiveness_rating ?? 0)
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-muted-foreground/30'
                                    }`}
                                  />
                                ))}
                                <span className="ml-1 text-xs font-semibold tabular-nums text-muted-foreground">
                                  {selected.effectiveness_rating}/5
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {selected.photo_path && (
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                            {t(
                              'medications.cabinet.packagingPhoto',
                              'Pill/Packaging Photo'
                            )}
                          </p>
                          <div className="relative aspect-video rounded-xl overflow-hidden border border-border/60 bg-muted/30 flex items-center justify-center">
                            <img
                              src={selected.photo_path}
                              alt={selected.display_name || selected.name}
                              className="object-cover w-full h-full"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {(selected.reason_text || selected.notes) && (
                        <div className="space-y-3 border-t border-border/50 pt-4 text-sm">
                          {selected.reason_text && (
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                                {t('medications.cabinet.reason', 'Reason')}
                              </p>
                              <p className="mt-1 text-foreground/90">
                                {selected.reason_text}
                              </p>
                            </div>
                          )}
                          {selected.notes && (
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                                {t('medications.cabinet.notes', 'Notes')}
                              </p>
                              <p className="mt-1 whitespace-pre-wrap text-foreground/90">
                                {selected.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {isStockTrackable(selected) && (
                    <StockCard key={selected.id} med={selected} />
                  )}

                  {selected.is_glp1 ? (
                    <div className="space-y-5">
                      <Glp1Coach med={selected} />
                      <ScheduleManager med={selected} />
                    </div>
                  ) : (
                    <div className="space-y-5">
                      <ScheduleManager med={selected} />
                      <div className="rounded-2xl border border-border/60 bg-muted/20 px-4 py-3 text-xs text-muted-foreground flex items-center gap-2.5">
                        <Activity className="h-4 w-4 shrink-0 text-primary" />
                        <span>
                          <Trans
                            i18nKey="medications.cabinet.schedulesAndDailyChecklistsFor"
                            defaults={
                              'Schedules and daily checklists for non-GLP-1 medications are fully active. Manage schedule rules above, and log daily intake from the <strong>Log</strong> tab.'
                            }
                            components={{
                              strong: (
                                <strong className="font-semibold text-foreground" />
                              ),
                            }}
                          />
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'symptoms' && (
        // Open when Symptoms was turned off, it says so instead of the hub.
        <FeatureRoute feature="symptoms">
          <SymptomsHub
            variant="medications"
            selectedDate={selectedDate}
            onDateChange={(d) => setSearchParams({ date: d })}
            meds={meds as MedicationDetail[]}
            recentMedicationEntries={recentEntries}
          />
        </FeatureRoute>
      )}

      {/* Subtle Beta Footer Notice */}
      <div className="rounded-2xl border border-border/60 bg-muted/25 px-4 py-3 flex items-center gap-2.5 text-xs text-muted-foreground">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <p>
          <span className="font-semibold text-foreground/85">
            {t('medications.beta.title', 'Initial Beta Release')}:
          </span>{' '}
          {t(
            'medications.beta.description',
            'Please expect some rough edges. If you spot any bugs or issues, raise them on GitHub to help us improve!'
          )}
        </p>
      </div>
    </div>
  );
}
