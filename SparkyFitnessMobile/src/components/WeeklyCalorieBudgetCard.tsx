import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import type { WeeklyCalorieBudgetDay } from '@workspace/shared';
import DashboardCardHeader from './DashboardCardHeader';
import { useEnergyUnit } from '../hooks/useEnergyUnit';
import { energyUnitLabel, formatEnergyNumber } from '../utils/energyUnit';

interface WeeklyCalorieBudgetCardProps {
  budget: WeeklyCalorieBudgetDay;
  /** Calories logged on the shown day so far, kcal. */
  eatenToday: number;
}

/**
 * Used / remaining / the day's adjusted target for the weekly calorie budget,
 * all from the server's `weeklyCalorieBudget`; nothing is recomputed here.
 */
export default function WeeklyCalorieBudgetCard({
  budget,
  eatenToday,
}: WeeklyCalorieBudgetCardProps) {
  const { t } = useTranslation();
  const [accentPrimary] = useCSSVariable(['--color-accent-primary']) as [
    string,
  ];
  const energyUnit = useEnergyUnit();
  const unit = energyUnitLabel(energyUnit, t);
  const show = (kcal: number) => formatEnergyNumber(kcal, energyUnit);

  const used =
    budget.eatenSoFar + (budget.openEaten ?? 0) + Math.max(0, eatenToday);
  const remaining = budget.weekBudget - used;

  const daysLeft = t('weeklyBudget.daysLeft', {
    defaultValue_one: '{{count}} day left',
    defaultValue_other: '{{count}} days left',
    defaultValue: '{{count}} days left',
    count: budget.daysLeft,
  });

  const signedShift = `${budget.shift < 0 ? '−' : '+'}${show(Math.abs(budget.shift))}`;

  let reason: string;
  if (budget.countedDays === 0) {
    reason = t('weeklyBudget.reasonNoDays', {
      defaultValue:
        'No finished days counted yet this week, so this day keeps its own target.',
    });
  } else if (budget.shift === 0 && budget.carryover === 0) {
    reason = t('weeklyBudget.reasonOnTrack', {
      defaultValue:
        'You are on track for the week, so this day keeps its own target.',
    });
  } else if (budget.carryover > 0) {
    reason = t('weeklyBudget.reasonUnder', {
      defaultValue:
        '{{amount}} {{unit}} under so far, spread over {{daysLeft}}: {{shift}} {{unit}} on this day.',
      amount: show(budget.carryover),
      daysLeft,
      shift: signedShift,
      unit,
    });
  } else {
    reason = t('weeklyBudget.reasonOver', {
      defaultValue:
        '{{amount}} {{unit}} over so far, spread over {{daysLeft}}: {{shift}} {{unit}} on this day.',
      amount: show(-budget.carryover),
      daysLeft,
      shift: signedShift,
      unit,
    });
  }
  const limit =
    budget.limitedBy === 'cap'
      ? budget.daysLeft > 1
        ? t('weeklyBudget.limitedByCapLater', {
            defaultValue:
              'Limited to ±{{percent}}% of your daily target; the rest stays in the week for the later days.',
            percent: budget.maxShiftPercent,
          })
        : t('weeklyBudget.limitedByCap', {
            defaultValue: 'Limited to ±{{percent}}% of your daily target.',
            percent: budget.maxShiftPercent,
          })
      : budget.limitedBy === 'floor'
        ? t('weeklyBudget.limitedByFloor', {
            defaultValue: 'A safety floor limited how the change was shared.',
          })
        : null;

  const cyclingShare =
    budget.followsCycling && budget.shift !== 0
      ? t('weeklyBudget.cyclingShare', {
          defaultValue:
            'High days take a bigger share and low days a smaller one.',
        })
      : null;

  const stat = (value: string, label: string, testID: string) => (
    <View className="flex-1 items-center">
      <Text
        className="text-lg font-bold text-text-primary"
        style={{ fontVariant: ['tabular-nums'] }}
        testID={testID}
      >
        {value}
      </Text>
      <Text className="text-xs text-text-secondary text-center">{label}</Text>
    </View>
  );

  return (
    <View
      className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm"
      testID="weekly-calorie-budget-card"
    >
      <DashboardCardHeader
        icon="calendar"
        tint={accentPrimary || '#3b82f6'}
        eyebrow={t('dashboard.calorieBudgetEyebrow', {
          defaultValue: 'Calorie Budget',
        })}
        title={t('weeklyBudget.title', { defaultValue: 'Weekly budget' })}
        right={
          <View className="rounded-full bg-raised border border-border-subtle px-2.5 py-1">
            <Text
              className="text-xs font-semibold text-text-secondary"
              testID="weekly-budget-unit"
            >
              {unit}
            </Text>
          </View>
        }
      />
      <View className="flex-row">
        {stat(
          show(used),
          t('weeklyBudget.used', {
            defaultValue: 'Used of {{total}}',
            total: show(budget.weekBudget),
          }),
          'weekly-budget-used'
        )}
        {stat(
          show(remaining),
          t('weeklyBudget.remaining', { defaultValue: 'Remaining' }),
          'weekly-budget-remaining'
        )}
        {stat(
          show(budget.target),
          t('weeklyBudget.dayTarget', { defaultValue: 'Target for this day' }),
          'weekly-budget-target'
        )}
      </View>
      <Text
        className="text-xs text-text-secondary mt-2"
        testID="weekly-budget-reason"
      >
        {[reason, cyclingShare, limit].filter(Boolean).join(' ')}
      </Text>
    </View>
  );
}
