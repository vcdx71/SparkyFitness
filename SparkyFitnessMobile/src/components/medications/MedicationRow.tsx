import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';
import { getStockStatus, type Medication } from '@workspace/shared';
import { countNutrients } from '../../utils/supplements';
import { localizedDescribeSchedules } from '../../utils/medicationScheduleLocalization';
import { formatLocalizedDoseWithTotal } from '../../utils/medicationLocalization';
import { useAppLocale } from '../../localization';
import Icon from '../Icon';
import StockBadge from './StockBadge';
import { withAlpha } from '../../utils/colors';
import { useDeviceTimezone, useToday } from '../../hooks/useDeviceClock';

interface MedicationRowProps {
  medication: Medication;
  onPress: () => void;
}

/** One medication in the user's regimen. */
const MedicationRow: React.FC<MedicationRowProps> = ({
  medication,
  onPress,
}) => {
  const { t } = useTranslation();
  const appLocale = useAppLocale();
  const today = useToday();
  const timezone = useDeviceTimezone();
  const stockLevel = getStockStatus(medication, today, timezone)?.level ?? 'ok';
  const stockLabel =
    stockLevel === 'out'
      ? t('medications.stock.out', { defaultValue: 'Out of stock' })
      : stockLevel === 'low'
        ? t('medications.stock.low', { defaultValue: 'Low stock' })
        : null;
  const [iconDecorative, catPink, catTeal] = useCSSVariable([
    '--color-icon-decorative',
    '--color-cat-pink',
    '--color-cat-teal',
  ]) as [string, string, string];
  const badgeColor = medication.is_supplement ? catTeal : catPink;
  const nutrientCount = medication.is_supplement
    ? countNutrients(medication.nutrients)
    : 0;
  const sourceLabel = medication.source_id
    ? t('medications.card.fromAppleHealth', { defaultValue: 'Apple Health' })
    : null;
  const summary = [
    formatLocalizedDoseWithTotal(medication, null, appLocale),
    nutrientCount > 0
      ? t('medications.supplement.nutrientCount', {
          defaultValue: '{{count}} nutrients',
          defaultValue_one: '{{count}} nutrient',
          count: nutrientCount,
        })
      : null,
    localizedDescribeSchedules(t, medication.schedules ?? []),
  ]
    .filter((part) => part != null && part !== '')
    .join(' · ');
  // The visible badge is part of what the row says, so a screen reader hears
  // the source too.
  const accessibleSummary = [summary, sourceLabel, stockLabel]
    .filter((part) => part != null && part !== '')
    .join(' · ');

  return (
    <TouchableOpacity
      className="mx-4 mb-2 py-3.5 px-4 bg-surface border border-border-subtle rounded-2xl flex-row items-center shadow-sm"
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={t('medications.card.medicationA11y', {
        defaultValue: '{{name}}{{summary}}',
        name: medication.name,
        summary: accessibleSummary ? `, ${accessibleSummary}` : '',
      })}
    >
      <View
        className="h-10 w-10 rounded-xl items-center justify-center mr-3 shrink-0"
        style={{ backgroundColor: withAlpha(badgeColor, 0.14) }}
      >
        <Icon
          name={medication.is_supplement ? 'sparkles' : 'medication'}
          size={19}
          color={medication.is_active ? badgeColor : iconDecorative}
        />
      </View>
      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          <Text
            className={`text-base font-semibold flex-shrink ${medication.is_active ? 'text-text-primary' : 'text-text-muted'}`}
            numberOfLines={1}
          >
            {medication.name}
          </Text>
          <StockBadge level={stockLevel} />
          {medication.source_id && (
            <View className="rounded-full border border-border px-1.5 py-0.5">
              <Text className="text-[10px] text-text-muted">{sourceLabel}</Text>
            </View>
          )}
        </View>
        {summary !== '' && (
          <Text className="text-xs text-text-secondary mt-1" numberOfLines={1}>
            {summary}
          </Text>
        )}
      </View>
      <Icon name="chevron-forward" size={16} color={iconDecorative} />
    </TouchableOpacity>
  );
};

export default MedicationRow;
