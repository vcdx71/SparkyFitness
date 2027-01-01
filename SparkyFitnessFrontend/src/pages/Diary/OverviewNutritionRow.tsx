import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChevronRight,
  History,
  Plus,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import {
  NUTRIENT_DISPLAY_MODES,
  SALT_NUTRIENT_KEY,
  sodiumMgToSaltGrams,
  toDisplayCarbs,
} from '@workspace/shared';
import { Button } from '@/components/ui/button';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { useFoodLoggingPreferences } from '@/hooks/Settings/useFoodLoggingPreferences';
import { useCopyAllFoodEntriesFromYesterdayMutation } from '@/hooks/Diary/useFoodEntries';
import { DEFAULT_NUTRIENTS } from '@/constants/nutrients';
import { getEnergyUnitString } from '@/utils/nutritionCalculations';
import {
  formatNutrientValue,
  getNetCarbsValue,
  getNutrientMetadata,
} from '@/utils/nutrientUtils';
import { formatTimeOfDayString } from '@/utils/timeFormatters';
import { diaryEntryImages, usableFoodImages } from '@/utils/foodImages';
import type { DayTotals } from './NutritionSummaryCard';
import type { ExpandedGoals } from '@/types/goals';
import type { FoodEntry } from '@/types/food';
import type { FoodEntryMeal, MealTotals } from '@/types/meal';
import type { UserCustomNutrient } from '@/types/customNutrient';
import { cn } from '@/lib/utils';

export interface OverviewMealRowItem {
  id: string;
  name: string;
  type: string;
  calories: number;
  targetCalories?: number;
  defaultTime?: string | null;
  totals: MealTotals;
  entries: Array<FoodEntry | FoodEntryMeal>;
}

interface OverviewNutritionRowProps {
  selectedDate: string;
  dayTotals: DayTotals;
  goals: ExpandedGoals;
  calorieBalance?: {
    goal: number;
    eaten: number;
    burned: number;
    remaining: number;
  };
  calorieBudget?: number;
  meals: OverviewMealRowItem[];
  customNutrients?: UserCustomNutrient[];
  onOpenNutritionDetails: () => void;
  onOpenMeal: (mealId: string, openSearch?: boolean) => void;
}

const DEFAULT_SUMMARY_BAR_KEYS = ['protein', 'carbs', 'fat', 'dietary_fiber'];

const BASE_SUMMABLE_NUTRIENTS = new Set<string>([
  'calories',
  'protein',
  'carbs',
  'fat',
  'dietary_fiber',
  'sugars',
  'sodium',
  'cholesterol',
  'saturated_fat',
  'monounsaturated_fat',
  'polyunsaturated_fat',
  'trans_fat',
  'potassium',
  'vitamin_a',
  'vitamin_c',
  'iron',
  'calcium',
  'caffeine_mg',
  'water_ml',
  'alcohol_g',
  'added_sugars',
  SALT_NUTRIENT_KEY,
]);

const SUMMARY_BAR_CLASSES: Record<string, string> = {
  protein: 'bg-primary',
  carbs: 'bg-amber-500',
  fat: 'bg-violet-500',
  dietary_fiber: 'bg-emerald-500',
};

const MEAL_BADGE_STYLES: Record<string, { emoji: string; className: string }> =
  {
    breakfast: {
      emoji: '☕',
      className:
        'bg-amber-100 ring-amber-200 dark:bg-amber-900/40 dark:ring-amber-800/80',
    },
    lunch: {
      emoji: '🥪',
      className:
        'bg-orange-100 ring-orange-200 dark:bg-orange-900/40 dark:ring-orange-800/80',
    },
    snack: {
      emoji: '🍏',
      className:
        'bg-emerald-100 ring-emerald-200 dark:bg-emerald-900/40 dark:ring-emerald-800/80',
    },
    snacks: {
      emoji: '🍏',
      className:
        'bg-emerald-100 ring-emerald-200 dark:bg-emerald-900/40 dark:ring-emerald-800/80',
    },
    dinner: {
      emoji: '🍽️',
      className:
        'bg-indigo-100 ring-indigo-200 dark:bg-indigo-900/40 dark:ring-indigo-800/80',
    },
  };

const COMPACT_MEAL_NUTRIENT_LABELS: Record<
  string,
  { label: string; defaultLabel: string }
> = {
  carbs: { label: 'nutrition.carbs', defaultLabel: 'Carbs' },
  dietary_fiber: { label: 'nutrition.fiber', defaultLabel: 'Fiber' },
};

const mealBadgeFor = (key: string) => {
  const normalized = key.toLowerCase();
  return Object.hasOwn(MEAL_BADGE_STYLES, normalized)
    ? MEAL_BADGE_STYLES[normalized]
    : undefined;
};

const mealEntryName = (item: FoodEntry | FoodEntryMeal): string =>
  Array.isArray(item.foods)
    ? (item as FoodEntryMeal).name || ''
    : (item as FoodEntry).food_name || '';

const mealEntryImages = (item: FoodEntry | FoodEntryMeal): string[] => {
  if (!('foods' in item && 'entry_date' in item)) {
    return diaryEntryImages(item as FoodEntry);
  }
  const loggedMeal = item as FoodEntryMeal;
  const override = usableFoodImages(loggedMeal.images);
  return override.length > 0
    ? override
    : usableFoodImages(loggedMeal.meal_images);
};

const formatCompactNutrient = (
  key: string,
  value: number,
  customNutrients: UserCustomNutrient[]
): string => {
  const formatted = formatNutrientValue(key, value, customNutrients);
  return formatted.includes('.') ? formatted.replace(/\.?0+$/, '') : formatted;
};

const getMealNutrientValue = (
  key: string,
  totals: MealTotals,
  effectiveNetCarbs: boolean
): number => {
  if (key === SALT_NUTRIENT_KEY) {
    return sodiumMgToSaltGrams(totals.sodium) ?? 0;
  }
  const raw = totals[key as keyof MealTotals];
  const numeric =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string'
        ? parseFloat(raw) || 0
        : (totals.custom_nutrients?.[key] ?? 0);
  if (key === 'carbs' && effectiveNetCarbs) {
    return toDisplayCarbs(
      numeric,
      Number(totals.dietary_fiber ?? 0),
      'excluding_fiber'
    );
  }
  return numeric;
};

const OverviewNutritionRow = ({
  selectedDate,
  dayTotals,
  goals,
  calorieBalance,
  calorieBudget,
  meals,
  customNutrients = [],
  onOpenNutritionDetails,
  onOpenMeal,
}: OverviewNutritionRowProps) => {
  const { t } = useTranslation();
  const {
    energyUnit,
    convertEnergy,
    showNetCarbs,
    nutrientDisplayPreferences,
    timeFormat,
  } = usePreferences();
  const isMobile = useIsMobile();
  const platform = isMobile ? 'mobile' : 'desktop';
  const { nutrientDisplayMode, setNutrientDisplayMode, carbDisplayBasis } =
    useFoodLoggingPreferences();
  const {
    mutate: copyAllFromYesterday,
    dialog: yesterdayPrompt,
    isPending: copyingYesterday,
  } = useCopyAllFoodEntriesFromYesterdayMutation();

  const effectiveNetCarbs =
    showNetCarbs || carbDisplayBasis === 'excluding_fiber';
  const unitLabel = getEnergyUnitString(energyUnit);

  const cycleDisplayMode = () => {
    const next =
      NUTRIENT_DISPLAY_MODES[
        (NUTRIENT_DISPLAY_MODES.indexOf(nutrientDisplayMode) + 1) %
          NUTRIENT_DISPLAY_MODES.length
      ];
    if (next) setNutrientDisplayMode(next);
  };

  const displayModeLabel =
    nutrientDisplayMode === 'remaining'
      ? t('diary.overview.viewLeft', 'View: Left')
      : nutrientDisplayMode === 'both'
        ? t('diary.overview.viewBoth', 'View: Both')
        : t('diary.overview.viewEaten', 'View: Eaten');

  const eatenKcal = calorieBalance?.eaten ?? dayTotals.calories ?? 0;
  const burnedKcal = calorieBalance?.burned ?? 0;
  const budgetKcal =
    calorieBudget ?? calorieBalance?.goal ?? goals.calories ?? 2000;
  const remainingKcal = calorieBalance?.remaining ?? budgetKcal - eatenKcal;

  const eatenDisplay = Math.round(convertEnergy(eatenKcal, 'kcal', energyUnit));
  const burnedDisplay = Math.round(
    convertEnergy(burnedKcal, 'kcal', energyUnit)
  );
  const budgetDisplay = Math.round(
    convertEnergy(budgetKcal, 'kcal', energyUnit)
  );
  const remainingDisplay = Math.round(
    convertEnergy(remainingKcal, 'kcal', energyUnit)
  );

  const ringProgress =
    budgetKcal > 0 ? Math.min(1, Math.max(0, eatenKcal / budgetKcal)) : 0;
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - ringProgress);

  const ringHeadline =
    nutrientDisplayMode === 'consumed'
      ? eatenDisplay.toLocaleString()
      : Math.abs(remainingDisplay).toLocaleString();
  const ringSubLabel =
    nutrientDisplayMode === 'consumed'
      ? t('diary.overview.unitEaten', '{{unit}} eaten', { unit: unitLabel })
      : remainingDisplay < 0
        ? t('diary.overview.unitOver', '{{unit}} over', { unit: unitLabel })
        : t('diary.overview.unitLeft', '{{unit}} left', { unit: unitLabel });

  const summaryPreferences =
    nutrientDisplayPreferences.find(
      (p) => p.view_group === 'summary' && p.platform === platform
    ) ||
    nutrientDisplayPreferences.find(
      (p) => p.view_group === 'summary' && p.platform === 'desktop'
    );

  const quickInfoPreferences =
    nutrientDisplayPreferences.find(
      (p) => p.view_group === 'quick_info' && p.platform === platform
    ) ||
    nutrientDisplayPreferences.find(
      (p) => p.view_group === 'quick_info' && p.platform === 'desktop'
    );

  const visibleSummaryNutrients = useMemo(() => {
    const keys = summaryPreferences
      ? summaryPreferences.visible_nutrients
      : DEFAULT_SUMMARY_BAR_KEYS;
    return keys.filter((key) => key !== 'calories');
  }, [summaryPreferences]);

  const visibleMealNutrients = useMemo(() => {
    const rawKeys = quickInfoPreferences
      ? quickInfoPreferences.visible_nutrients
      : DEFAULT_NUTRIENTS;
    const customNames = new Set(customNutrients.map((cn) => cn.name));
    return rawKeys.filter(
      (key) => BASE_SUMMABLE_NUTRIENTS.has(key) || customNames.has(key)
    );
  }, [quickInfoPreferences, customNutrients]);

  const showMealCalories = visibleMealNutrients.includes('calories');
  const extraMealNutrients = useMemo(
    () => visibleMealNutrients.filter((key) => key !== 'calories'),
    [visibleMealNutrients]
  );

  const macros = useMemo(() => {
    return visibleSummaryNutrients.map((key) => {
      const isSalt = key === SALT_NUTRIENT_KEY;
      const metadata = getNutrientMetadata(key, customNutrients);
      const rawValue = isSalt
        ? (sodiumMgToSaltGrams(dayTotals.sodium) ?? 0)
        : ((dayTotals[key as keyof DayTotals] as number | undefined) ??
          dayTotals.custom_nutrients?.[key] ??
          0);
      const value =
        key === 'carbs' && effectiveNetCarbs
          ? getNetCarbsValue(dayTotals.carbs, dayTotals.dietary_fiber)
          : Number(rawValue) || 0;

      const rawGoal = isSalt
        ? sodiumMgToSaltGrams(goals.sodium)
        : goals[key as keyof ExpandedGoals];
      const baseGoal =
        typeof rawGoal === 'number'
          ? rawGoal
          : (goals.custom_nutrients?.[key] ?? 0);
      const goal =
        key === 'carbs' && effectiveNetCarbs
          ? toDisplayCarbs(
              baseGoal,
              goals.dietary_fiber ?? 0,
              'excluding_fiber'
            )
          : baseGoal;

      const label =
        key === 'carbs' && effectiveNetCarbs
          ? t('nutrition.netCarbs', 'Net Carbs')
          : t(metadata.label, metadata.defaultLabel);
      const unit = metadata.unit;
      const pct =
        goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0;

      const eatenText = formatCompactNutrient(key, value, customNutrients);
      const goalText = formatCompactNutrient(key, goal, customNutrients);
      const leftText = formatCompactNutrient(
        key,
        Math.max(0, goal - value),
        customNutrients
      );

      const summary =
        nutrientDisplayMode === 'remaining' && goal > 0
          ? t('diary.overview.amountLeft', '{{value}}{{unit}} left', {
              value: leftText,
              unit,
            })
          : nutrientDisplayMode === 'both' && goal > 0
            ? `${eatenText} / ${goalText}${unit}`
            : `${eatenText}${unit}`;

      return {
        key,
        label,
        pct,
        summary,
        barClass: SUMMARY_BAR_CLASSES[key],
        barColor: SUMMARY_BAR_CLASSES[key] ? undefined : metadata.chartColor,
      };
    });
  }, [
    visibleSummaryNutrients,
    customNutrients,
    dayTotals,
    goals,
    effectiveNetCarbs,
    nutrientDisplayMode,
    t,
  ]);

  const macroCalSplit = useMemo(() => {
    const pCal = (dayTotals.protein ?? 0) * 4;
    const cCal = (dayTotals.carbs ?? 0) * 4;
    const fCal = (dayTotals.fat ?? 0) * 9;
    const total = pCal + cCal + fCal;
    if (total <= 0) return null;
    const pPct = Math.round((pCal / total) * 100);
    const cPct = Math.round((cCal / total) * 100);
    const fPct = Math.max(0, 100 - pPct - cPct);
    return { pPct, cPct, fPct };
  }, [dayTotals]);

  const netDisplay = Math.round(
    convertEnergy(eatenKcal - burnedKcal, 'kcal', energyUnit)
  );

  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left Card: Calories & Macros */}
        <section className="sf-card flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                <Utensils className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                  {t('diary.nutritionSummary', 'Nutrition Summary')}
                </p>
                <h3 className="truncate text-base font-bold leading-tight text-foreground">
                  {t('diary.overview.caloriesAndMacros', 'Calories & macros')}
                </h3>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={cycleDisplayMode}
                className="h-8 rounded-full px-3 text-xs font-medium"
              >
                {displayModeLabel}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onOpenNutritionDetails}
                className="h-8 rounded-full px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                {t('diary.details', 'Details')}
              </Button>
            </div>
          </div>

          <div className="my-auto flex flex-col items-center gap-6 py-5 sm:flex-row">
            {/* Calorie Ring */}
            <button
              type="button"
              onClick={onOpenNutritionDetails}
              className="group relative grid h-[132px] w-[132px] shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title={t('diary.nutrientBreakdown', 'Nutrient Breakdown')}
            >
              <svg
                viewBox="0 0 128 128"
                className="h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  stroke="hsl(var(--muted))"
                  strokeWidth="11"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    remainingKcal < 0
                      ? 'hsl(var(--destructive))'
                      : 'hsl(var(--primary))'
                  }
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  className="transition-[stroke-dashoffset] duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold leading-none tabular-nums text-foreground">
                  {ringHeadline}
                </span>
                <span className="mt-1 text-[11px] font-medium text-muted-foreground">
                  {ringSubLabel}
                </span>
              </div>
            </button>

            {/* Eaten / Exercise / Budget + Configured Summary Nutrient Bars */}
            <div className="w-full min-w-0 flex-1 space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <p className="text-xs text-muted-foreground">
                    {t('diary.overview.eaten', 'Eaten')}
                  </p>
                  <p className="text-lg font-bold tabular-nums text-foreground">
                    {eatenDisplay.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    {t('diary.exercise', 'Exercise')}
                  </p>
                  <p className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    +{burnedDisplay.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    {t('diary.overview.budget', 'Budget')}
                  </p>
                  <p className="text-lg font-bold tabular-nums text-foreground">
                    {budgetDisplay.toLocaleString()}
                  </p>
                </div>
              </div>

              {macros.length > 0 && (
                <div
                  data-testid="overview-summary-nutrients"
                  className="grid grid-cols-2 gap-x-5 gap-y-3"
                >
                  {macros.map((m) => (
                    <div key={m.key} className="min-w-0 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-1 text-xs">
                        <span className="truncate font-medium text-muted-foreground">
                          {m.label}
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums text-foreground">
                          {m.summary}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            'h-full rounded-full transition-[width] duration-300',
                            m.barClass
                          )}
                          style={{
                            width: `${m.pct}%`,
                            ...(m.barColor
                              ? { backgroundColor: m.barColor }
                              : {}),
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
            <span>
              {t('diary.overview.netShort', 'Net: {{net}} {{unit}}', {
                net: netDisplay.toLocaleString(),
                unit: unitLabel,
              })}
            </span>
            {macroCalSplit && (
              <span className="tabular-nums">
                {t(
                  'diary.overview.macroSplit',
                  'P {{p}}% · C {{c}}% · F {{f}}%',
                  {
                    p: macroCalSplit.pPct,
                    c: macroCalSplit.cPct,
                    f: macroCalSplit.fPct,
                  }
                )}
              </span>
            )}
          </div>
        </section>

        {/* Right Card: Unified Meals Card */}
        <section className="sf-card flex flex-col rounded-2xl border border-border/80 bg-card p-4 sm:p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <UtensilsCrossed className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                  {t('diary.overview.foodDiaryEyebrow', 'Food Diary')}
                </p>
                <h3 className="truncate text-base font-bold leading-tight text-foreground">
                  {t('diary.overview.mealsTitle', 'Meals')}
                </h3>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={copyingYesterday}
              onClick={() => copyAllFromYesterday({ targetDate: selectedDate })}
              className="h-8 gap-1.5 rounded-full px-3 text-xs font-medium"
            >
              <History className="h-3.5 w-3.5" />
              {t('diary.overview.copyYesterday', 'Copy Yesterday')}
            </Button>
          </div>

          <div className="mt-4 divide-y divide-border/60">
            {meals.map((meal) => {
              const uniqueImages = Array.from(
                new Set(meal.entries.flatMap(mealEntryImages).filter(Boolean))
              );
              const previewImages = uniqueImages.slice(0, 3);
              const extraImageCount = Math.max(
                0,
                uniqueImages.length - previewImages.length
              );
              const foodSummary = meal.entries
                .map(mealEntryName)
                .filter(Boolean)
                .join(', ');
              const kcalDisplay = Math.round(
                convertEnergy(
                  meal.totals?.calories ?? meal.calories,
                  'kcal',
                  energyUnit
                )
              );
              const targetDisplay = meal.targetCalories
                ? Math.round(
                    convertEnergy(meal.targetCalories, 'kcal', energyUnit)
                  )
                : null;
              const badgeStyle =
                mealBadgeFor(meal.type) ?? mealBadgeFor(meal.name);
              const mealStartTime = meal.defaultTime
                ? formatTimeOfDayString(meal.defaultTime, timeFormat ?? '12h')
                : null;

              const mealNutrientItems =
                meal.entries.length > 0 && extraMealNutrients.length > 0
                  ? extraMealNutrients.map((key) => {
                      const metadata = getNutrientMetadata(
                        key,
                        customNutrients
                      );
                      const value = getMealNutrientValue(
                        key,
                        meal.totals,
                        effectiveNetCarbs
                      );
                      const compactLabel = COMPACT_MEAL_NUTRIENT_LABELS[key];
                      const label =
                        key === 'carbs' && effectiveNetCarbs
                          ? t('nutrition.netCarbs', 'Net Carbs')
                          : compactLabel
                            ? t(compactLabel.label, compactLabel.defaultLabel)
                            : t(metadata.label, metadata.defaultLabel);
                      return {
                        key,
                        label,
                        value: formatCompactNutrient(
                          key,
                          value,
                          customNutrients
                        ),
                        unit: metadata.unit,
                        dotColor: metadata.chartColor,
                      };
                    })
                  : [];

              return (
                <div key={meal.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMeal(meal.id, meal.entries.length === 0)
                      }
                      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1 py-1 text-left transition-colors hover:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {/* Meal type icon badge — always preserved (never replaced by an entry photo) */}
                      <span
                        aria-hidden="true"
                        data-testid={`overview-meal-icon-${meal.id}`}
                        className={cn(
                          'grid h-9 w-9 shrink-0 place-items-center rounded-full ring-2 shadow-xs',
                          badgeStyle
                            ? badgeStyle.className
                            : 'bg-muted/70 text-muted-foreground ring-border/70'
                        )}
                      >
                        {badgeStyle ? (
                          <span className="text-base leading-none select-none">
                            {badgeStyle.emoji}
                          </span>
                        ) : (
                          <Utensils className="h-4 w-4 text-muted-foreground" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold leading-tight text-foreground">
                          {meal.name}
                        </p>
                        {mealStartTime ? (
                          <p className="truncate text-[11px] text-muted-foreground mt-0.5">
                            {t('mealCard.fromTime', 'from {{time}}', {
                              time: mealStartTime,
                            })}
                          </p>
                        ) : meal.entries.length === 0 ? (
                          <p className="truncate text-xs text-muted-foreground mt-0.5">
                            {t(
                              'diary.overview.tapToAddFood',
                              'Nothing logged yet — tap to add'
                            )}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {showMealCalories && (
                          <span
                            className={cn(
                              'whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] sm:text-xs font-semibold tabular-nums',
                              meal.entries.length > 0
                                ? 'bg-primary/15 text-primary'
                                : 'text-muted-foreground'
                            )}
                          >
                            {kcalDisplay.toLocaleString()}
                            {targetDisplay
                              ? ` / ${targetDisplay.toLocaleString()}`
                              : ''}{' '}
                            {unitLabel}
                          </span>
                        )}
                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-muted-foreground/70"
                          aria-hidden="true"
                        />
                      </div>
                    </button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onOpenMeal(meal.id, true)}
                      aria-label={t('mealCard.addFoodTo', 'Add Food to')}
                      title={t('mealCard.addFoodTo', 'Add Food to')}
                      className="h-8 w-8 shrink-0 rounded-full border border-border/70 bg-muted/40 text-muted-foreground hover:border-primary/40 hover:bg-primary/15 hover:text-primary"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  {(foodSummary ||
                    mealNutrientItems.length > 0 ||
                    previewImages.length > 0) && (
                    <div className="mt-1.5 space-y-1.5 px-1">
                      {(foodSummary || previewImages.length > 0) && (
                        <button
                          type="button"
                          onClick={() => onOpenMeal(meal.id, false)}
                          className="flex w-full items-center justify-between gap-2 text-left transition-opacity hover:opacity-85"
                        >
                          <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                            {foodSummary}
                          </p>
                          {previewImages.length > 0 && (
                            <span className="flex shrink-0 items-center gap-1">
                              {previewImages.map((src, idx) => (
                                <img
                                  key={`${meal.id}-thumb-${idx}-${src}`}
                                  src={src}
                                  alt=""
                                  loading="lazy"
                                  className="h-6 w-6 rounded-md object-cover ring-1 ring-border/70"
                                />
                              ))}
                              {extraImageCount > 0 && (
                                <span className="grid h-6 min-w-6 place-items-center rounded-md bg-muted px-1 text-[10px] font-semibold text-muted-foreground">
                                  +{extraImageCount}
                                </span>
                              )}
                            </span>
                          )}
                        </button>
                      )}

                      {mealNutrientItems.length > 0 && (
                        <div
                          data-testid={`overview-meal-nutrients-${meal.id}`}
                          className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] tabular-nums"
                        >
                          {mealNutrientItems.map((item) => (
                            <span
                              key={item.key}
                              className="inline-flex items-center gap-1 text-muted-foreground"
                            >
                              <span
                                className="h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{ backgroundColor: item.dotColor }}
                                aria-hidden="true"
                              />
                              <span>{item.label}</span>
                              <span className="font-semibold text-foreground">
                                {item.value}
                                {item.unit}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
      {yesterdayPrompt}
    </>
  );
};

export default OverviewNutritionRow;
