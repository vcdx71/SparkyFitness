import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileUp,
  FileSpreadsheet,
  FlaskConical,
  Merge,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Type,
} from 'lucide-react';
import {
  LAB_MARKER_PRESETS,
  buildLabMarkers,
  effectiveLabRange,
  labMarkerHistory,
  labMarkerQueryFromId,
  labMergeDestinations,
  labResultStatus,
  labSexFromGender,
  withLabMarkerNames,
  type LabFastingFilter,
  type LabMarker,
  type LabMarkerLabels,
  type LabResultResponse,
} from '@workspace/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import ConfirmationDialog from '@/components/ui/ConfirmationDialog';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { useProfileQuery } from '@/hooks/Settings/useProfile';
import {
  LAB_HISTORY_LIMIT,
  useDeleteLabImports,
  useDeleteLabMarker,
  useDeleteLabResult,
  useLabHistory,
  useLabMarkerNames,
  useLabMarkers,
  useLatestLabResults,
} from '@/hooks/Labs/useLabResults';
import LabImportDialog from './LabImportDialog';
import ClinicalRecordImportDialog from '@/pages/Settings/ClinicalRecordImportDialog';
import { invalidateClinicalRecords } from '@/hooks/ClinicalRecords/useClinicalRecords';
import LabMarkerChart from './LabMarkerChart';
import LabResultDialog from './LabResultDialog';
import LabMarkerMergeDialog from './LabMarkerMergeDialog';
import LabMarkerRenameDialog from './LabMarkerRenameDialog';
import LabResultMoveDialog from './LabResultMoveDialog';
import LabResultsByDate from './LabResultsByDate';
import { LabFastingBadge } from './LabFastingControl';
import { formatLabRange, labNumber, labResultText } from './labFormat';
import { PageHeader, SectionHeader } from '@/components/PageHeader';
import {
  PILL_TAB_RAIL_CLASS,
  secondaryChipClass,
} from '@/components/pageHeaderStyles';
import { cn } from '@/lib/utils';

type LabStatusFilter = 'all' | 'flagged' | 'in_range';

const statusPillClass = (status: string) => {
  if (status === 'in_range') {
    return 'border-emerald-500/20 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15';
  }
  if (status === 'low') {
    return 'border-amber-500/25 bg-amber-500/12 text-amber-700 dark:text-amber-400 hover:bg-amber-500/15';
  }
  return 'border-rose-500/25 bg-rose-500/12 text-rose-700 dark:text-rose-400 hover:bg-rose-500/15';
};

/** Horizontal visual reference-range gauge showing where a value sits. */
function LabRangeBar({
  value,
  low,
  high,
  status,
  compact = false,
}: {
  value: number | null | undefined;
  low: number | null;
  high: number | null;
  status: string;
  compact?: boolean;
}) {
  if (value == null || (low == null && high == null)) return null;

  let minTrack: number;
  let maxTrack: number;
  if (low != null && high != null && high > low) {
    const span = high - low;
    minTrack = Math.min(low - span * 0.45, value - span * 0.15);
    maxTrack = Math.max(high + span * 0.45, value + span * 0.15);
  } else if (high != null) {
    const ref = Math.max(Math.abs(high), 1);
    minTrack = Math.min(0, value - ref * 0.15);
    maxTrack = Math.max(high * 1.45, value + ref * 0.15);
  } else {
    const ref = Math.max(Math.abs(low!), 1);
    minTrack = Math.min(low! * 0.55, value - ref * 0.15);
    maxTrack = Math.max(low! * 1.65, value + ref * 0.15);
  }
  if (maxTrack <= minTrack) return null;

  const pct = (n: number) =>
    Math.min(100, Math.max(0, ((n - minTrack) / (maxTrack - minTrack)) * 100));
  const bandStart = low != null ? pct(low) : 0;
  const bandEnd = high != null ? pct(high) : 100;
  const dotPos = pct(value);
  const dotColor =
    status === 'in_range'
      ? 'bg-emerald-500'
      : status === 'low'
        ? 'bg-amber-500'
        : 'bg-rose-500';

  return (
    <div className={compact ? 'mt-2' : 'space-y-1.5'}>
      <div
        className={cn(
          'relative w-full rounded-full bg-muted/70',
          compact ? 'h-1.5' : 'h-2.5'
        )}
      >
        <div
          className="absolute inset-y-0 rounded-full bg-emerald-500/25 border border-emerald-500/30"
          style={{
            left: `${bandStart}%`,
            width: `${Math.max(4, bandEnd - bandStart)}%`,
          }}
        />
        <span
          className={cn(
            'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card shadow-xs',
            compact ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5',
            dotColor
          )}
          style={{ left: `${dotPos}%` }}
        />
      </div>
      {!compact && (
        <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
          <span>{low != null ? `≥ ${labNumber(low)}` : ''}</span>
          <span>{high != null ? `≤ ${labNumber(high)}` : ''}</span>
        </div>
      )}
    </div>
  );
}

const Labs = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const profile = useProfileQuery(user?.id);
  const sex = labSexFromGender(profile.data?.gender);

  const customMarkers = useLabMarkers();
  const latest = useLatestLabResults();

  // Built-in markers are named from the catalog, or by the user's own name
  // for them.
  const catalogLabels: LabMarkerLabels = useMemo(
    () =>
      Object.fromEntries(
        LAB_MARKER_PRESETS.map((p) => [
          p.key,
          t(`labs.markers.${p.key}`, p.displayName),
        ])
      ),
    [t]
  );
  const markerNames = useLabMarkerNames();
  const labels: LabMarkerLabels = useMemo(
    () => withLabMarkerNames(catalogLabels, markerNames.data ?? []),
    [catalogLabels, markerNames.data]
  );

  const markers = useMemo(
    () =>
      buildLabMarkers(customMarkers.data ?? [], latest.data ?? [], labels, sex),
    [customMarkers.data, latest.data, labels, sex]
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = markers.find((m) => m.id === selectedId) ?? null;

  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [clinicalImportOpen, setClinicalImportOpen] = useState(false);
  const [editing, setEditing] = useState<LabResultResponse | null>(null);
  const [deleteResult, setDeleteResult] = useState<LabResultResponse | null>(
    null
  );
  const [deleteMarker, setDeleteMarker] = useState(false);
  const [deleteImports, setDeleteImports] = useState(false);
  const [view, setView] = useState<'marker' | 'date'>('marker');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<LabStatusFilter>('all');
  const [renameOpen, setRenameOpen] = useState(false);
  const [moving, setMoving] = useState<LabResultResponse | null>(null);
  const [merge, setMerge] = useState<{ source: LabMarker | null } | null>(null);
  const [fastingFilter, setFastingFilter] = useState<LabFastingFilter>('all');

  const history = useLabHistory(
    selected ? labMarkerQueryFromId(selected.id) : null,
    selected?.id ?? ''
  );
  const deleteResultMutation = useDeleteLabResult();
  const deleteMarkerMutation = useDeleteLabMarker();
  const deleteImportsMutation = useDeleteLabImports();

  const allResults = history.data ?? [];
  const {
    results,
    hasFasting,
    points,
    notPlotted,
    lastPlotted,
    range,
    fallback,
    unitless,
  } = labMarkerHistory(allResults, selected, fastingFilter);
  const chartUnit = lastPlotted?.unit ?? '';

  const markerMeta = useMemo(() => {
    let inRangeCount = 0;
    let flaggedCount = 0;
    let latestDate: string | null = null;
    const statusById = new Map<string, string>();
    const rangeById = new Map<
      string,
      { low: number | null; high: number | null }
    >();

    for (const marker of markers) {
      if (marker.latest) {
        if (!latestDate || marker.latest.entry_date > latestDate) {
          latestDate = marker.latest.entry_date;
        }
        const status = labResultStatus(marker.latest, marker);
        statusById.set(marker.id, status);
        if (status === 'in_range') inRangeCount += 1;
        else if (status === 'low' || status === 'high') flaggedCount += 1;

        rangeById.set(marker.id, effectiveLabRange(marker.latest, marker));
      }
    }

    const latestPanelCount = latestDate
      ? markers.filter((m) => m.latest?.entry_date === latestDate).length
      : 0;
    const evaluatedCount = inRangeCount + flaggedCount;
    const inRangePct =
      evaluatedCount > 0
        ? Math.round((inRangeCount / evaluatedCount) * 100)
        : null;

    return {
      inRangeCount,
      flaggedCount,
      evaluatedCount,
      inRangePct,
      latestDate,
      latestPanelCount,
      statusById,
      rangeById,
    };
  }, [markers]);

  const filteredMarkers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return markers.filter((marker) => {
      if (q && !marker.name.toLowerCase().includes(q)) return false;
      if (statusFilter === 'all') return true;
      const status = markerMeta.statusById.get(marker.id) ?? 'unknown';
      if (statusFilter === 'in_range') return status === 'in_range';
      return status === 'low' || status === 'high';
    });
  }, [markers, searchQuery, statusFilter, markerMeta.statusById]);

  const newestPoint = points[points.length - 1];
  const priorPoint = points[points.length - 2];
  const selectedDelta =
    points.length >= 2 && newestPoint && priorPoint
      ? {
          diff: newestPoint.value - priorPoint.value,
          priorDay: priorPoint.day,
        }
      : null;

  const statusLabel = (result: LabResultResponse, marker: LabMarker) => {
    const status = labResultStatus(
      result,
      marker === selected ? fallback : marker
    );
    if (status === 'unknown') return null;
    const text =
      status === 'low'
        ? t('labs.status.low', 'Low')
        : status === 'high'
          ? t('labs.status.high', 'High')
          : t('labs.status.inRange', 'In range');
    return (
      <Badge
        variant="outline"
        className={cn(
          'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
          statusPillClass(status)
        )}
      >
        {text}
      </Badge>
    );
  };

  const loading = customMarkers.isLoading || latest.isLoading;
  // Built from empty data, a failed load would look like no results at all.
  const loadFailed = customMarkers.isError || latest.isError;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('pageHeader.eyebrows.labs', 'Health Records')}
        title={t('nav.labs', 'Lab results')}
        description={t(
          'pageHeader.subtitles.labs',
          'Track lab biomarkers, reference ranges, and clinical imports.'
        )}
        actions={
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex h-8 sm:h-9 items-center gap-1.5 rounded-full bg-card px-3 sm:px-3.5 text-xs font-semibold"
                >
                  <FileUp className="h-3.5 w-3.5" />
                  <span>{t('labs.import.dataCta', 'Import data')}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                  onSelect={() => setImportOpen(true)}
                  className="cursor-pointer"
                >
                  <FileUp className="mr-2 h-4 w-4" />
                  <span>
                    {t('labs.import.fromReport', 'From a report (PDF / image)')}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => setClinicalImportOpen(true)}
                  className="cursor-pointer"
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  <span>
                    {t('labs.import.clinicalRecord', 'From C-CDA (XML / zip)')}
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              size="sm"
              className="h-8 sm:h-9 rounded-full px-3.5 sm:px-4 text-xs font-semibold"
              onClick={() => setAddOpen(true)}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              {t('labs.add', 'Add lab result')}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 sm:h-9 sm:w-9 rounded-full"
                  aria-label={t('labs.moreActions', 'More actions')}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={() => setMerge({ source: selected })}
                >
                  <Merge className="mr-2 h-4 w-4" />
                  {t('labs.merge.menu', 'Merge markers…')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDeleteImports(true)}>
                  {t('labs.import.deleteTitle', 'Delete imported results')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      ) : loadFailed ? (
        <Card>
          <CardContent
            role="alert"
            className="py-10 text-center text-destructive"
          >
            {t('labs.loadFailed', 'Could not load your lab results.')}
          </CardContent>
        </Card>
      ) : markers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/12 text-primary">
              <FlaskConical className="h-6 w-6" />
            </div>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              {t(
                'labs.empty',
                'No lab results yet. Add a result like HbA1c, LDL or vitamin D and track it over time.'
              )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button className="rounded-full" onClick={() => setAddOpen(true)}>
                <Plus className="mr-1.5 h-4 w-4" />
                {t('labs.add', 'Add lab result')}
              </Button>
              <Button
                variant="outline"
                className="rounded-full bg-card"
                onClick={() => setImportOpen(true)}
              >
                <FileUp className="mr-1.5 h-4 w-4" />
                {t('labs.import.fromReport', 'From a report (PDF / image)')}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Full-width KPI summary strip */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <Card>
              <CardContent className="flex items-center gap-3.5 p-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                  <FlaskConical className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    {t('labs.summary.trackedEyebrow', 'Tracked')}
                  </p>
                  <p className="mt-0.5 text-2xl font-bold leading-none tabular-nums text-foreground">
                    {markers.length}
                  </p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {t('labs.summary.biomarkers', 'Biomarkers')}
                  </p>
                </div>
              </CardContent>
            </Card>

            <button
              type="button"
              onClick={() => {
                setView('marker');
                setStatusFilter((cur) =>
                  cur === 'in_range' ? 'all' : 'in_range'
                );
              }}
              className="text-left"
            >
              <Card
                className={cn(
                  'h-full transition-colors hover:border-emerald-500/40',
                  statusFilter === 'in_range' && 'border-emerald-500/50'
                )}
              >
                <CardContent className="flex items-center gap-3.5 p-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/12 text-emerald-500">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                      {t('labs.summary.withinRangeEyebrow', 'Optimal')}
                    </p>
                    <p className="mt-0.5 text-2xl font-bold leading-none tabular-nums text-foreground">
                      {markerMeta.inRangeCount}
                      {markerMeta.inRangePct !== null && (
                        <span className="ml-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          {markerMeta.inRangePct}%
                        </span>
                      )}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {t('labs.summary.withinRange', 'Within range')}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </button>

            <button
              type="button"
              onClick={() => {
                setView('marker');
                setStatusFilter((cur) =>
                  cur === 'flagged' ? 'all' : 'flagged'
                );
              }}
              className="text-left"
            >
              <Card
                className={cn(
                  'h-full transition-colors hover:border-rose-500/40',
                  statusFilter === 'flagged' && 'border-rose-500/50'
                )}
              >
                <CardContent className="flex items-center gap-3.5 p-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-500/12 text-rose-500">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                      {t('labs.summary.attentionEyebrow', 'Attention')}
                    </p>
                    <p className="mt-0.5 text-2xl font-bold leading-none tabular-nums text-foreground">
                      {markerMeta.flaggedCount}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {t('labs.summary.outOfRange', 'Out of range')}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </button>

            <Card>
              <CardContent className="flex items-center gap-3.5 p-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-500/12 text-sky-500">
                  <CalendarDays className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    {t('labs.summary.latestEyebrow', 'Latest Panel')}
                  </p>
                  <p className="mt-0.5 text-lg font-bold leading-tight tabular-nums text-foreground truncate">
                    {markerMeta.latestDate ?? '—'}
                  </p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {markerMeta.latestPanelCount > 0
                      ? t('labs.summary.testedCount', {
                          count: markerMeta.latestPanelCount,
                          defaultValue_one: '{{count}} marker tested',
                          defaultValue_other: '{{count}} markers tested',
                        })
                      : t('labs.summary.noDates', 'No dated tests')}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* View tabs + status filter chips */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={view}
              onValueChange={(next) => setView(next as 'marker' | 'date')}
            >
              <TabsList className={cn(PILL_TAB_RAIL_CLASS, 'h-auto')}>
                <TabsTrigger
                  value="marker"
                  className="shrink-0 whitespace-nowrap rounded-xl px-3.5 h-8 text-xs font-medium data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs data-[state=active]:ring-1 data-[state=active]:ring-border/75 data-[state=active]:font-semibold"
                >
                  {t('labs.view.byMarker', 'By marker')}
                </TabsTrigger>
                <TabsTrigger
                  value="date"
                  className="shrink-0 whitespace-nowrap rounded-xl px-3.5 h-8 text-xs font-medium data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs data-[state=active]:ring-1 data-[state=active]:ring-border/75 data-[state=active]:font-semibold"
                >
                  {t('labs.view.byDate', 'By date')}
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {view === 'marker' && (
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', t('labs.filter.all', 'All')],
                    ['flagged', t('labs.filter.flagged', 'Out of range')],
                    ['in_range', t('labs.filter.withinRange', 'Within range')],
                  ] as const
                ).map(([value, label]) => (
                  <Button
                    key={value}
                    variant="ghost"
                    size="sm"
                    onClick={() => setStatusFilter(value)}
                    className={secondaryChipClass(statusFilter === value)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {view === 'date' ? (
            <LabResultsByDate
              markers={markers}
              labels={labels}
              statusLabel={statusLabel}
              onEdit={setEditing}
              onOpenMarker={(id) => {
                setSelectedId(id);
                setFastingFilter('all');
                setView('marker');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)] lg:items-start">
              {/* Left Rail: Biomarkers list */}
              <Card>
                <CardContent className="p-4 sm:p-5 space-y-4">
                  <SectionHeader
                    icon={FlaskConical}
                    tone="primary"
                    eyebrow={t('labs.list.eyebrow', '{{count}} biomarkers', {
                      count: filteredMarkers.length,
                    })}
                    title={t('labs.list.title', 'All markers')}
                  />

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t(
                        'labs.list.searchPlaceholder',
                        'Filter biomarkers...'
                      )}
                      className="h-9 rounded-full bg-muted/30 pl-9 text-sm"
                    />
                  </div>

                  {filteredMarkers.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border/60 bg-muted/15 py-8 px-4 text-center text-sm text-muted-foreground">
                      {t(
                        'labs.list.noMatches',
                        'No biomarkers match your current filter.'
                      )}
                    </div>
                  ) : (
                    <ul
                      className="space-y-2 max-h-[680px] overflow-y-auto pr-0.5"
                      aria-label={t('nav.labs', 'Lab results')}
                    >
                      {filteredMarkers.map((marker) => {
                        const markerStatus =
                          markerMeta.statusById.get(marker.id) ?? 'unknown';
                        const markerRange = markerMeta.rangeById.get(
                          marker.id
                        ) ?? { low: null, high: null };
                        const isSelected = marker.id === selectedId;

                        return (
                          <li key={marker.id}>
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => {
                                setSelectedId(marker.id);
                                setFastingFilter('all');
                              }}
                              className={cn(
                                'w-full rounded-xl border px-3.5 py-3 text-left transition-all',
                                isSelected
                                  ? 'border-primary/45 bg-primary/[0.08] shadow-xs'
                                  : 'border-border/60 bg-muted/20 hover:border-primary/30 hover:bg-muted/35'
                              )}
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="min-w-0">
                                  <div className="truncate font-semibold text-sm text-foreground">
                                    {marker.name}
                                  </div>
                                  <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                    {marker.latest
                                      ? marker.latest.entry_date
                                      : t('labs.noResults', 'No results')}
                                  </div>
                                </div>
                                {marker.latest && (
                                  <div className="flex max-w-[58%] shrink-0 items-center gap-2">
                                    <span className="min-w-0 break-words text-sm font-bold tabular-nums text-foreground">
                                      {labResultText(marker.latest)}
                                    </span>
                                    {statusLabel(marker.latest, marker)}
                                  </div>
                                )}
                              </div>
                              {marker.latest?.value_numeric != null && (
                                <LabRangeBar
                                  compact
                                  value={marker.latest.value_numeric}
                                  low={markerRange.low}
                                  high={markerRange.high}
                                  status={markerStatus}
                                />
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {/* Right Column: Selected Marker Detail OR Full-Width Panel Overview */}
              {selected ? (
                <div className="space-y-5 min-w-0">
                  <Card>
                    <CardContent className="p-5 sm:p-6 space-y-5">
                      <SectionHeader
                        icon={Activity}
                        tone={
                          markerMeta.statusById.get(selected.id) === 'high' ||
                          markerMeta.statusById.get(selected.id) === 'low'
                            ? 'rose'
                            : 'emerald'
                        }
                        eyebrow={t('labs.detail.eyebrow', 'Selected Biomarker')}
                        title={selected.name}
                        description={
                          formatLabRange(range.low, range.high, chartUnit)
                            ? t(
                                'labs.referenceRange',
                                'Reference range: {{range}}',
                                {
                                  range: formatLabRange(
                                    range.low,
                                    range.high,
                                    chartUnit
                                  ),
                                }
                              )
                            : undefined
                        }
                        action={
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Button
                              size="sm"
                              className="rounded-full px-3.5"
                              onClick={() => setAddOpen(true)}
                            >
                              <Plus className="mr-1 h-4 w-4" />
                              {t('labs.add', 'Add lab result')}
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 rounded-full"
                              aria-label={t(
                                'labs.rename.title',
                                'Rename marker'
                              )}
                              onClick={() => setRenameOpen(true)}
                            >
                              <Type className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 rounded-full"
                              aria-label={t(
                                'labs.merge.withThis',
                                'Merge this marker into another'
                              )}
                              onClick={() => setMerge({ source: selected })}
                            >
                              <Merge className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              aria-label={t(
                                'labs.deleteMarker',
                                'Delete marker and all results'
                              )}
                              onClick={() => setDeleteMarker(true)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        }
                      />

                      {/* Latest value hero + full reference range meter */}
                      {selected.latest &&
                        (() => {
                          const latestRange = effectiveLabRange(
                            selected.latest,
                            fallback
                          );
                          const latestStatus = labResultStatus(
                            selected.latest,
                            fallback
                          );
                          return (
                            <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-3">
                              <div className="flex flex-wrap items-baseline justify-between gap-3">
                                <div className="flex items-baseline gap-2.5 flex-wrap">
                                  <span className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
                                    {labResultText(selected.latest)}
                                  </span>
                                  <span className="text-xs text-muted-foreground tabular-nums">
                                    {selected.latest.entry_date}
                                  </span>
                                </div>
                                {selectedDelta && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground border border-border/60 tabular-nums">
                                    {selectedDelta.diff >= 0 ? (
                                      <TrendingUp className="h-3.5 w-3.5 text-primary" />
                                    ) : (
                                      <TrendingDown className="h-3.5 w-3.5 text-primary" />
                                    )}
                                    {selectedDelta.diff > 0 ? '+' : ''}
                                    {labNumber(selectedDelta.diff)} vs{' '}
                                    {selectedDelta.priorDay}
                                  </span>
                                )}
                              </div>
                              {selected.latest.value_numeric != null && (
                                <LabRangeBar
                                  value={selected.latest.value_numeric}
                                  low={latestRange.low}
                                  high={latestRange.high}
                                  status={latestStatus}
                                />
                              )}
                            </div>
                          );
                        })()}

                      {hasFasting && (
                        <div
                          role="group"
                          aria-label={t('labs.fasting.filter', 'Show results')}
                          className="flex flex-wrap gap-1.5"
                        >
                          {(
                            [
                              ['all', t('labs.fasting.all', 'All')],
                              ['fasting', t('labs.fasting.yes', 'Fasting')],
                              [
                                'not_fasting',
                                t('labs.fasting.no', 'Not fasting'),
                              ],
                            ] as const
                          ).map(([value, label]) => (
                            <Button
                              key={value}
                              size="sm"
                              variant="ghost"
                              aria-pressed={fastingFilter === value}
                              className={secondaryChipClass(
                                fastingFilter === value
                              )}
                              onClick={() => setFastingFilter(value)}
                            >
                              {label}
                            </Button>
                          ))}
                        </div>
                      )}

                      {history.isLoading ? (
                        <Skeleton className="h-64 w-full rounded-xl" />
                      ) : history.isError ? (
                        <p role="alert" className="text-sm text-destructive">
                          {t(
                            'labs.loadFailed',
                            'Could not load your lab results.'
                          )}
                        </p>
                      ) : !points.length && notPlotted ? null : (
                        <div className="rounded-xl border border-border/50 bg-muted/10 p-3">
                          <LabMarkerChart
                            points={points}
                            unit={chartUnit}
                            low={range.low}
                            high={range.high}
                          />
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {!history.isError && (
                    <Card>
                      <CardContent className="p-5 sm:p-6 space-y-4">
                        <SectionHeader
                          icon={Clock}
                          tone="sky"
                          eyebrow={t('labs.history.eyebrow', 'Timeline')}
                          title={t('labs.history.title', 'Recorded results')}
                          description={
                            notPlotted > 0
                              ? t('labs.chartOtherUnits', {
                                  count: notPlotted,
                                  defaultValue_one:
                                    '{{count}} result with a missing or different unit is not plotted.',
                                  defaultValue_other:
                                    '{{count}} results with missing or different units are not plotted.',
                                })
                              : undefined
                          }
                        />

                        {results.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-border/60 bg-muted/15 py-6 text-center text-sm text-muted-foreground">
                            {t('labs.noResults', 'No results')}
                          </p>
                        ) : (
                          <ul className="space-y-2">
                            {[...results]
                              .sort((a, b) =>
                                b.entry_date.localeCompare(a.entry_date)
                              )
                              .map((result) => (
                                <li
                                  key={result.id}
                                  className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/20 px-4 py-3"
                                >
                                  <div className="min-w-0">
                                    <div className="text-sm font-bold tabular-nums text-foreground">
                                      {labResultText(result)}
                                      {result.value_numeric !== null &&
                                        !unitless &&
                                        !result.unit.trim() && (
                                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                                            {t(
                                              'labs.unknownUnit',
                                              'Unit missing'
                                            )}
                                          </span>
                                        )}
                                    </div>
                                    <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                      {result.entry_date}
                                      {result.lab_name
                                        ? ` · ${result.lab_name}`
                                        : ''}
                                    </div>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    <LabFastingBadge fasting={result.fasting} />
                                    {statusLabel(result, selected)}
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-8 w-8 rounded-full"
                                      aria-label={t('common.edit', 'Edit')}
                                      onClick={() => setEditing(result)}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-8 w-8 rounded-full"
                                      aria-label={t(
                                        'labs.move.title',
                                        'Move result'
                                      )}
                                      onClick={() => setMoving(result)}
                                    >
                                      <ArrowRightLeft className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                      aria-label={t(
                                        'labs.deleteTitle',
                                        'Delete result'
                                      )}
                                      onClick={() => setDeleteResult(result)}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </li>
                              ))}
                          </ul>
                        )}
                        {allResults.length >= LAB_HISTORY_LIMIT && (
                          <p className="text-xs text-muted-foreground">
                            {t(
                              'labs.historyCutOff',
                              'History shows at most the newest {{count}} results.',
                              { count: LAB_HISTORY_LIMIT }
                            )}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                <div className="space-y-5 min-w-0">
                  <Card>
                    <CardContent className="p-6 space-y-6">
                      <SectionHeader
                        icon={Activity}
                        tone="emerald"
                        eyebrow={t('labs.overview.eyebrow', 'Panel Summary')}
                        title={t('labs.overview.title', 'Biomarker health')}
                        description={t(
                          'labs.overview.subtitle',
                          'Select any biomarker on the left to inspect its reference range band, historical trend, and lab notes.'
                        )}
                      />

                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-[160px_minmax(0,1fr)] items-center rounded-2xl border border-border/60 bg-muted/15 p-5">
                        {/* In-range donut gauge */}
                        <div className="mx-auto relative grid h-36 w-36 place-items-center">
                          <svg
                            viewBox="0 0 120 120"
                            className="h-36 w-36 -rotate-90"
                            aria-hidden="true"
                          >
                            <circle
                              cx="60"
                              cy="60"
                              r="48"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="10"
                              className="text-muted/60"
                            />
                            {markerMeta.inRangePct !== null && (
                              <circle
                                cx="60"
                                cy="60"
                                r="48"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="10"
                                strokeLinecap="round"
                                strokeDasharray={2 * Math.PI * 48}
                                strokeDashoffset={
                                  2 *
                                  Math.PI *
                                  48 *
                                  (1 - markerMeta.inRangePct / 100)
                                }
                                className="text-emerald-500 transition-all duration-500"
                              />
                            )}
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                            <span className="text-3xl font-bold tabular-nums text-foreground">
                              {markerMeta.inRangePct !== null
                                ? `${markerMeta.inRangePct}%`
                                : '—'}
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                              {t('labs.overview.optimalLabel', 'Optimal')}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] p-3.5">
                              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-emerald-700 dark:text-emerald-400">
                                {t('labs.summary.withinRange', 'Within range')}
                              </p>
                              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                {markerMeta.inRangeCount}
                              </p>
                            </div>
                            <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.07] p-3.5">
                              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-rose-700 dark:text-rose-400">
                                {t('labs.summary.outOfRange', 'Out of range')}
                              </p>
                              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                                {markerMeta.flaggedCount}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="rounded-full bg-card"
                              onClick={() => setImportOpen(true)}
                            >
                              <FileUp className="mr-1.5 h-3.5 w-3.5" />
                              {t(
                                'labs.overview.importPdf',
                                'Import PDF report'
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="rounded-full bg-card"
                              onClick={() => setView('date')}
                            >
                              <CalendarDays className="mr-1.5 h-3.5 w-3.5" />
                              {t(
                                'labs.overview.browseByDate',
                                'Browse by test date'
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {(addOpen || editing) && (
        <LabResultDialog
          key={editing?.id ?? selected?.id ?? 'new'}
          open
          onOpenChange={(open) => {
            if (!open) {
              setAddOpen(false);
              setEditing(null);
            }
          }}
          markers={markers}
          labels={labels}
          sex={sex}
          marker={addOpen ? selected : null}
          result={editing}
        />
      )}

      {moving && (
        <LabResultMoveDialog
          result={moving}
          markers={markers}
          labels={labels}
          onOpenChange={(open) => !open && setMoving(null)}
        />
      )}

      {renameOpen && selected && (
        <LabMarkerRenameDialog
          marker={selected}
          catalogName={
            selected.markerKey &&
            catalogLabels[selected.markerKey] !== selected.name
              ? catalogLabels[selected.markerKey]
              : undefined
          }
          onOpenChange={setRenameOpen}
          onMergeInstead={() => {
            setRenameOpen(false);
            setMerge({ source: selected });
          }}
        />
      )}

      {merge && (
        <LabMarkerMergeDialog
          markers={labMergeDestinations(markers, labels, sex)}
          initialSource={merge.source}
          onOpenChange={(open) => !open && setMerge(null)}
          onMerged={(targetId) => {
            setSelectedId(targetId);
            setFastingFilter('all');
          }}
        />
      )}

      {importOpen && (
        <LabImportDialog
          open
          onOpenChange={setImportOpen}
          markers={markers}
          labels={labels}
          sex={sex}
        />
      )}

      {clinicalImportOpen && (
        <ClinicalRecordImportDialog
          open
          onOpenChange={setClinicalImportOpen}
          onImportComplete={() => {
            // Refreshes the labs and check-in measurement queries
            invalidateClinicalRecords(queryClient);
          }}
        />
      )}

      <ConfirmationDialog
        open={deleteResult !== null}
        onOpenChange={(open) => !open && setDeleteResult(null)}
        title={t('labs.deleteTitle', 'Delete result')}
        description={t('labs.deleteMessage', 'Delete this lab result?')}
        variant="destructive"
        confirmLabel={t('common.delete', 'Delete')}
        onConfirm={() => {
          if (deleteResult) deleteResultMutation.mutate(deleteResult.id);
          setDeleteResult(null);
        }}
      />
      <ConfirmationDialog
        open={deleteMarker}
        onOpenChange={setDeleteMarker}
        title={t('labs.deleteMarkerTitle', 'Delete marker')}
        description={t(
          'labs.deleteMarkerMessage',
          'Delete {{name}} and all of its results? This cannot be undone.',
          { name: selected?.name ?? '' }
        )}
        variant="destructive"
        confirmLabel={t('common.delete', 'Delete')}
        onConfirm={() => {
          if (selected) {
            deleteMarkerMutation.mutate(
              selected.markerKey
                ? { markerKey: selected.markerKey }
                : { markerId: selected.markerId as string },
              { onSuccess: () => setSelectedId(null) }
            );
          }
          setDeleteMarker(false);
        }}
      />
      <ConfirmationDialog
        open={deleteImports}
        onOpenChange={setDeleteImports}
        title={t('labs.import.deleteTitle', 'Delete imported results')}
        description={t(
          'labs.import.deleteMessage',
          'Delete every result that was imported from a report, and any marker of your own left empty? Results you entered yourself are kept.'
        )}
        variant="destructive"
        confirmLabel={t('common.delete', 'Delete')}
        onConfirm={() => {
          deleteImportsMutation.mutate(undefined, {
            onSuccess: (deleted) => {
              toast({
                title: t('labs.import.deleted', {
                  count: deleted.results,
                  defaultValue_one: 'Deleted {{count}} imported result',
                  defaultValue_other: 'Deleted {{count}} imported results',
                }),
              });
              setSelectedId(null);
            },
          });
          setDeleteImports(false);
        }}
      />
    </div>
  );
};

export default Labs;
