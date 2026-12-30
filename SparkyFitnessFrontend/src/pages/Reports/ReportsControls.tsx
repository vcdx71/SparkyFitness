import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { DateRangePickerWithPresets } from '@/components/ui/DateRangeWithPresets';
import { Button } from '@/components/ui/button';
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
  type LucideIcon,
} from 'lucide-react';
import { filterByFeature, type FeatureKey } from '@workspace/shared';
import Tooth from '@/components/icons/Tooth';
import { useWebFeatures } from '@/hooks/Settings/useWebFeatures';
import {
  PILL_TAB_RAIL_CLASS,
  pillTabClass,
} from '@/components/pageHeaderStyles';
import { cn } from '@/lib/utils';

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

  // A report of an optional feature names it in `feature`; its pill leaves
  // while that feature is off (Settings > Features).
  const reportTypes: {
    id: string;
    label: string;
    icon: LucideIcon;
    feature?: FeatureKey;
  }[] = [
    {
      id: 'overview',
      label: t('reports.weeklyReportTab', 'Weekly report'),
      icon: Sparkles,
    },
    {
      id: 'charts',
      label: t('reports.nutrientsTab', 'Nutrients'),
      icon: BarChart3,
    },
    {
      id: 'measurements',
      label: t('reports.measurementsTab', 'Measurements'),
      icon: Activity,
    },
    {
      id: 'heart-rate',
      label: t('reports.heartRateTab', 'Heart Rate'),
      icon: Heart,
    },
    {
      id: 'fasting',
      label: t('reports.fasting.insightsTab', 'Fasting'),
      icon: TrendingUp,
      feature: 'fasting',
    },
    {
      id: 'oral-care',
      label: t('reports.oralCareTab', 'Oral care'),
      icon: Tooth,
      feature: 'oralCare',
    },
    {
      id: 'exercise-charts',
      label: t('reports.exerciseProgressTab', 'Exercise'),
      icon: Dumbbell,
    },
    {
      id: 'sleep-analytics',
      label: t('reports.sleepTab', 'Sleep'),
      icon: BedDouble,
    },
    {
      id: 'stress-analytics',
      label: t('reports.stressTab', 'Stress'),
      icon: Activity,
    },
    {
      id: 'medications-reports',
      label: t('reports.medicationsTab', 'Medications'),
      icon: Pill,
      feature: 'medications',
    },
    {
      id: 'symptoms-reports',
      label: t('reports.symptomsTab', 'Symptoms'),
      icon: HeartPulse,
      feature: 'symptoms',
    },
    {
      id: 'table',
      label: t('reports.tableTab', 'Table'),
      icon: TableIcon,
    },
    {
      id: 'custom',
      label: t('reports.customTab', 'Custom'),
      icon: SlidersHorizontal,
    },
    {
      id: 'compare',
      label: t('reports.compareTab', 'Compare'),
      icon: GitCompareArrows,
    },
  ];

  return (
    <div className="w-full flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      {/* Navigation Pills */}
      <div className={cn(PILL_TAB_RAIL_CLASS, 'flex-1 justify-start')}>
        {filterByFeature(reportTypes, isShown).map((type) => {
          const Icon = type.icon;
          const isActive = activeTab === type.id;
          return (
            <Button
              key={type.id}
              variant="ghost"
              size="sm"
              onClick={() => onTabChange(type.id)}
              className={pillTabClass(isActive)}
            >
              <Icon
                className={cn(
                  'w-4 h-4',
                  isActive ? 'text-primary' : 'text-muted-foreground'
                )}
              />
              <span>{type.label}</span>
            </Button>
          );
        })}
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
