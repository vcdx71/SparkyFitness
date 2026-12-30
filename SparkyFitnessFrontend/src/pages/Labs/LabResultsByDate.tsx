import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, FlaskConical, Pencil } from 'lucide-react';
import {
  LAB_MARKER_PRESETS,
  labPresetName,
  labResultMarkerId,
  labResultsByDate,
  type LabMarker,
  type LabMarkerLabels,
  type LabResultResponse,
} from '@workspace/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  LAB_HISTORY_LIMIT,
  useAllLabResults,
} from '@/hooks/Labs/useLabResults';
import { formatLabRange, labResultText } from './labFormat';
import { LabFastingBadge } from './LabFastingControl';
import { SectionHeader } from '@/components/PageHeader';
import { cn } from '@/lib/utils';

/** The most results the server returns for this list, newest first. */
const RESULT_LIMIT = 5000;

interface LabResultsByDateProps {
  markers: LabMarker[];
  labels: LabMarkerLabels;
  /** The status badge of a result, judged against its marker. */
  statusLabel: (
    result: LabResultResponse,
    marker: LabMarker
  ) => React.ReactNode;
  onEdit: (result: LabResultResponse) => void;
  /** Opens a marker's trend. */
  onOpenMarker: (markerId: string) => void;
}

/** Every result of one test day, picked from the days that have results. */
const LabResultsByDate = ({
  markers,
  labels,
  statusLabel,
  onEdit,
  onOpenMarker,
}: LabResultsByDateProps) => {
  const { t } = useTranslation();
  const all = useAllLabResults();
  const days = useMemo(() => labResultsByDate(all.data ?? []), [all.data]);
  const [picked, setPicked] = useState<string | null>(null);
  const date = picked ?? days[0]?.date ?? '';
  const day = days.find((d) => d.date === date) ?? null;
  const markerById = useMemo(
    () => new Map(markers.map((m) => [m.id, m])),
    [markers]
  );

  if (all.isLoading) return <Skeleton className="h-48 w-full" />;
  if (all.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {t('labs.loadFailed', 'Could not load your lab results.')}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:items-start">
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <SectionHeader
            icon={CalendarDays}
            tone="sky"
            eyebrow={t('labs.byDate.eyebrow', 'Test Dates')}
            title={t('labs.byDate.pick', 'Date of test')}
          />
          <div className="space-y-1.5">
            <Label htmlFor="lab-by-date" className="sr-only">
              {t('labs.byDate.pick', 'Date of test')}
            </Label>
            <Input
              id="lab-by-date"
              type="date"
              value={date}
              onChange={(e) => setPicked(e.target.value)}
            />
          </div>
          <ul
            className="max-h-[520px] space-y-1.5 overflow-y-auto pr-0.5"
            aria-label={t('labs.byDate.days', 'Days with results')}
          >
            {days.map((d) => (
              <li key={d.date}>
                <button
                  type="button"
                  aria-pressed={d.date === date}
                  onClick={() => setPicked(d.date)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all',
                    d.date === date
                      ? 'border-primary/45 bg-primary/[0.08] font-semibold text-foreground shadow-xs'
                      : 'border-border/60 bg-muted/20 text-foreground/85 hover:border-primary/30 hover:bg-muted/35'
                  )}
                >
                  <span className="tabular-nums">{d.date}</span>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
                    {d.results.length}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {(all.data?.length ?? 0) >= RESULT_LIMIT && (
            <p className="text-xs text-muted-foreground">
              {t(
                'labs.byDate.limit',
                'Showing your newest 5,000 results. Older days are not listed.'
              )}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-5 sm:p-6 space-y-4">
          <SectionHeader
            icon={FlaskConical}
            tone="primary"
            eyebrow={t('labs.byDate.panelEyebrow', 'Lab Panel')}
            title={
              day
                ? t('labs.byDate.resultsOn', 'Results on {{date}}', {
                    date: day.date,
                  })
                : t('labs.byDate.noPanel', 'Lab results')
            }
            description={
              day
                ? t('labs.summary.testedCount', {
                    count: day.results.length,
                    defaultValue_one: '{{count}} marker tested',
                    defaultValue_other: '{{count}} markers tested',
                  })
                : undefined
            }
          />
          {!day ? (
            <p className="rounded-xl border border-dashed border-border/60 bg-muted/15 py-10 text-center text-sm text-muted-foreground">
              {t('labs.byDate.none', 'No results on this day.')}
            </p>
          ) : (
            <ul
              className="space-y-2"
              aria-label={t('labs.byDate.resultsOn', 'Results on {{date}}', {
                date: day.date,
              })}
            >
              {day.results.map((result) => {
                const marker = markerById.get(labResultMarkerId(result));
                const preset = LAB_MARKER_PRESETS.find(
                  (p) => p.key === result.marker_key
                );
                const name =
                  marker?.name ??
                  (preset ? labPresetName(preset, labels) : null);
                const range = formatLabRange(
                  result.ref_range_low,
                  result.ref_range_high,
                  result.unit
                );
                return (
                  <li
                    key={result.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/20 px-4 py-3"
                  >
                    <div className="min-w-0">
                      {marker ? (
                        <button
                          type="button"
                          className="truncate text-left text-sm font-semibold text-foreground hover:text-primary transition-colors"
                          onClick={() => onOpenMarker(marker.id)}
                        >
                          {marker.name}
                        </button>
                      ) : (
                        <span className="text-sm font-semibold text-foreground">
                          {name ??
                            t('labs.byDate.unknownMarker', 'Unknown marker')}
                        </span>
                      )}
                      <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        <span className="font-semibold text-foreground/85">
                          {labResultText(result)}
                        </span>
                        {range ? ` · Ref ${range}` : ''}
                        {result.lab_name ? ` · ${result.lab_name}` : ''}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <LabFastingBadge fasting={result.fasting} />
                      {marker && statusLabel(result, marker)}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-full"
                        aria-label={t('common.edit', 'Edit')}
                        onClick={() => onEdit(result)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
      {(all.data?.length ?? 0) >= LAB_HISTORY_LIMIT && (
        <p className="text-xs text-muted-foreground lg:col-span-2">
          {t(
            'labs.historyCutOff',
            'History shows at most the newest {{count}} results.',
            { count: LAB_HISTORY_LIMIT }
          )}
        </p>
      )}
    </div>
  );
};

export default LabResultsByDate;
