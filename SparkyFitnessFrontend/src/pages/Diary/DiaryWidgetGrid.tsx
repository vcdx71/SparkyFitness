import { useMemo, type ComponentType, type ReactNode } from 'react';
import WidgetGrid from '@/components/widgets/WidgetGrid';
import {
  generateDefaultLayouts,
  isCustomReportWidgetKey,
  isMealWidgetKey,
  withCustomReportTiles,
  type DashboardLayouts,
} from '@/utils/dashboardLayout';

export interface DiaryWidget {
  key: string;
  title: string;
  icon: ComponentType<{ className?: string }>;
  render: () => ReactNode;
  /** Drop the frame outside edit mode (meal cards form one timeline). */
  seamless?: boolean;
  /** With `seamless`, whether to draw the timeline rail (default true). */
  rail?: boolean;
}

interface DiaryWidgetGridProps {
  widgets: DiaryWidget[];
  toolbarContainer?: HTMLElement | null;
}

const PAGE_KEY = 'diary';

// Shown in the default Overview: Daily Scores, unified Calories & Meals row,
// Hydration / Medications / Sessions row, 4-card 14-Day Trends strip, plus
// active Routines/Injuries. Classic granular cards remain 1-click accessible
// inside Overview dialogs or can be unhidden via Customize.
const HIDDEN_BY_DEFAULT = [
  'energy',
  'nutrition',
  'water',
  'exercise',
  'healthMetrics',
  'bodyBatteryStress',
  'weight',
  'challenges',
  'achievements',
  'caffeine',
  'bloodAlcohol',
];

const diaryDefaultLayouts = (widgetKeys: string[]): DashboardLayouts =>
  withCustomReportTiles(
    generateDefaultLayouts(widgetKeys.filter(isMealWidgetKey)),
    widgetKeys.filter(isCustomReportWidgetKey)
  );

const DiaryWidgetGrid = ({
  widgets,
  toolbarContainer,
}: DiaryWidgetGridProps) => {
  // Saved reports and classic per-meal cards stay hidden by default while the
  // unified Meals card sits in Row 2; users can restore any of them via Customize.
  const reportKeys = useMemo(
    () => widgets.map((w) => w.key).filter(isCustomReportWidgetKey),
    [widgets]
  );
  const mealKeys = useMemo(
    () => widgets.map((w) => w.key).filter(isMealWidgetKey),
    [widgets]
  );
  const defaultHidden = useMemo(
    () => [...HIDDEN_BY_DEFAULT, ...mealKeys, ...reportKeys],
    [mealKeys, reportKeys]
  );
  return (
    <WidgetGrid
      pageKey={PAGE_KEY}
      widgets={widgets}
      generateDefaultLayouts={diaryDefaultLayouts}
      defaultHidden={defaultHidden}
      hiddenByDefault={defaultHidden}
      toolbarContainer={toolbarContainer}
    />
  );
};

export default DiaryWidgetGrid;
