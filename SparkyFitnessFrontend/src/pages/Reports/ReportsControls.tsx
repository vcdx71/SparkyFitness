import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { DateRangePickerWithPresets } from '@/components/ui/DateRangeWithPresets';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  BarChart3,
  TrendingUp,
  Dumbbell,
  BedDouble,
  Activity,
  Table as TableIcon,
  Pill,
  HeartPulse,
  Heart,
  GitCompareArrows,
  SlidersHorizontal,
  Sparkles,
  LayoutGrid,
  ChevronDown,
  type LucideIcon,
  Toilet,
} from 'lucide-react';
import { filterByFeature, type FeatureKey } from '@workspace/shared';
import Tooth from '@/components/icons/Tooth';
import { useWebFeatures } from '@/hooks/Settings/useWebFeatures';
import { pillTabClass } from '@/components/pageHeaderStyles';
import { cn } from '@/lib/utils';

type ReportGroupId =
  'overview' | 'nutritionBody' | 'trainingRecovery' | 'health' | 'tools';

interface ReportTabDef {
  id: string;
  label: string;
  icon: LucideIcon;
  group: ReportGroupId;
  feature?: FeatureKey;
}

interface ReportsControlsProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  showDateRange: boolean;
  /** First day on record; offers the "All time" range when set. */
  allTimeStart?: string | null;
  /** Shown under the date range, beside the report pills. */
  action?: ReactNode;
}

const ReportsControls = ({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  activeTab,
  onTabChange,
  showDateRange,
  allTimeStart,
  action,
}: ReportsControlsProps) => {
  const { t } = useTranslation();
  const { isShown } = useWebFeatures();
  const [pickerOpen, setPickerOpen] = useState(false);
  const railRef = useRef<HTMLDivElement | null>(null);
  const activeTabRef = useRef<HTMLButtonElement | null>(null);

  // A report of an optional feature names it in `feature`; its pill leaves
  // while that feature is off (Settings > Features).
  const reportTypes: ReportTabDef[] = [
    {
      id: 'overview',
      label: t('reports.weeklyReportTab', 'Weekly report'),
      icon: Sparkles,
      group: 'overview',
    },
    {
      id: 'charts',
      label: t('reports.nutrientsTab', 'Nutrients'),
      icon: BarChart3,
      group: 'nutritionBody',
    },
    {
      id: 'measurements',
      label: t('reports.measurementsTab', 'Measurements'),
      icon: Activity,
      group: 'nutritionBody',
    },
    {
      id: 'heart-rate',
      label: t('reports.heartRateTab', 'Heart Rate Analytics'),
      icon: Heart,
      group: 'trainingRecovery',
    },
    {
      id: 'fasting',
      label: t('reports.fasting.insightsTab', 'Fasting'),
      icon: TrendingUp,
      group: 'nutritionBody',
      feature: 'fasting',
    },
    {
      id: 'oral-care',
      label: t('reports.oralCareTab', 'Oral care'),
      icon: Tooth,
      group: 'health',
      feature: 'oralCare',
    },
    {
      id: 'bowel',
      label: t('reports.bowelTab', 'Bowel'),
      icon: Toilet,
      group: 'health',
      feature: 'bowelTracking',
    },
    {
      id: 'exercise-charts',
      label: t('reports.exerciseProgressTab', 'Exercise Progress'),
      icon: Dumbbell,
      group: 'trainingRecovery',
    },
    {
      id: 'sleep-analytics',
      label: t('reports.sleepTab', 'Sleep'),
      icon: BedDouble,
      group: 'trainingRecovery',
    },
    {
      id: 'stress-analytics',
      label: t('reports.stressTab', 'Stress'),
      icon: Activity,
      group: 'trainingRecovery',
    },
    {
      id: 'medications-reports',
      label: t('reports.medicationsTab', 'Medications'),
      icon: Pill,
      group: 'health',
      feature: 'medications',
    },
    {
      id: 'symptoms-reports',
      label: t('reports.symptomsTab', 'Symptoms'),
      icon: HeartPulse,
      group: 'health',
      feature: 'symptoms',
    },
    {
      id: 'table',
      label: t('reports.tableTab', 'Table View'),
      icon: TableIcon,
      group: 'tools',
    },
    {
      id: 'custom',
      label: t('reports.customTab', 'Custom'),
      icon: SlidersHorizontal,
      group: 'tools',
    },
    {
      id: 'compare',
      label: t('reports.compareTab', 'Compare'),
      icon: GitCompareArrows,
      group: 'tools',
    },
  ];

  const visibleReportTypes = filterByFeature(reportTypes, isShown);

  const groupedReports = (() => {
    const groups: {
      id: ReportGroupId;
      label: string;
      items: ReportTabDef[];
    }[] = [
      {
        id: 'overview',
        label: t('reports.groups.overview', 'Overview'),
        items: [],
      },
      {
        id: 'nutritionBody',
        label: t('reports.groups.nutritionBody', 'Nutrition & Body'),
        items: [],
      },
      {
        id: 'trainingRecovery',
        label: t('reports.groups.trainingRecovery', 'Training & Recovery'),
        items: [],
      },
      {
        id: 'health',
        label: t('reports.groups.health', 'Health'),
        items: [],
      },
      {
        id: 'tools',
        label: t('reports.groups.tools', 'Tools'),
        items: [],
      },
    ];
    const byId = new Map(groups.map((g) => [g.id, g]));
    for (const item of visibleReportTypes) {
      byId.get(item.group)?.items.push(item);
    }
    return groups.filter((g) => g.items.length > 0);
  })();

  // Keep the selected report pill centered in the horizontal strip when switching tabs.
  useEffect(() => {
    activeTabRef.current?.scrollIntoView?.({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeTab]);

  return (
    <div className="w-full flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      {/* Single-row report switcher: quick-jump grid popover + horizontally scrollable pill strip */}
      <div className="flex min-w-0 flex-1 items-center gap-1 rounded-2xl border border-border/70 bg-muted/45 p-1">
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={t('reports.allReportsMenu', 'All reports')}
              title={t('reports.allReportsMenu', 'All reports')}
              className="h-9 shrink-0 gap-1 rounded-xl border border-border/60 bg-card/85 px-2.5 text-xs font-semibold text-foreground hover:bg-card"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-primary" />
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-[min(92vw,420px)] rounded-2xl p-3.5 space-y-3.5"
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {t('reports.allReportsMenu', 'All reports')}
              </p>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {visibleReportTypes.length}
              </span>
            </div>
            <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-0.5">
              {groupedReports.map((group) => (
                <div key={group.id} className="space-y-1.5">
                  <p className="px-1 text-[10px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                    {group.label}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {group.items.map((type) => {
                      const Icon = type.icon;
                      const isActive = activeTab === type.id;
                      return (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => {
                            onTabChange(type.id);
                            setPickerOpen(false);
                          }}
                          className={cn(
                            'flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-all',
                            isActive
                              ? 'border-primary/45 bg-primary/10 font-semibold text-foreground shadow-xs'
                              : 'border-border/50 bg-muted/20 font-medium text-muted-foreground hover:border-primary/30 hover:bg-muted/40 hover:text-foreground'
                          )}
                        >
                          <Icon
                            className={cn(
                              'h-3.5 w-3.5 shrink-0',
                              isActive
                                ? 'text-primary'
                                : 'text-muted-foreground'
                            )}
                          />
                          <span className="truncate">{type.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <div className="h-5 w-px shrink-0 bg-border/60" aria-hidden="true" />

        <div
          ref={railRef}
          onWheel={(e) => {
            const el = railRef.current;
            if (!el || el.scrollWidth <= el.clientWidth) return;
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              el.scrollLeft += e.deltaY;
            }
          }}
          className="no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-x-auto scroll-smooth pr-2"
        >
          {visibleReportTypes.map((type) => {
            const Icon = type.icon;
            const isActive = activeTab === type.id;
            return (
              <Button
                key={type.id}
                ref={isActive ? activeTabRef : undefined}
                variant="ghost"
                size="sm"
                onClick={() => onTabChange(type.id)}
                className={pillTabClass(isActive)}
              >
                <Icon
                  className={cn(
                    'w-4 h-4 shrink-0',
                    isActive ? 'text-primary' : 'text-muted-foreground'
                  )}
                />
                <span>{type.label}</span>
              </Button>
            );
          })}
        </div>
      </div>

      {(showDateRange || action) && (
        <div className="shrink-0 flex flex-wrap items-center justify-center lg:justify-end gap-2">
          {/* Secondary Filter: Date Picker */}
          {showDateRange && (
            <DateRangePickerWithPresets
              startDate={startDate}
              endDate={endDate}
              onStartDateChange={onStartDateChange}
              onEndDateChange={onEndDateChange}
              allTimeStart={allTimeStart}
            />
          )}
          {action}
        </div>
      )}
    </div>
  );
};

export default ReportsControls;
