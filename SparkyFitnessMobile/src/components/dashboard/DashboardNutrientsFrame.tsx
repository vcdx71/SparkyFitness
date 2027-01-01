import { useState, type ReactNode } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';
import DashboardCardHeader from '../DashboardCardHeader';
import Icon from '../Icon';

const MIN_TWO_COLUMN_WIDTH = 260;
// Estimate the content width until the grid reports its actual layout.
const HORIZONTAL_PADDING = 2 * (16 + 12);

export default function DashboardNutrientsFrame({
  children,
  onPressDetails,
}: {
  children: (widthClassName: 'w-full' | undefined) => ReactNode;
  onPressDetails?: () => void;
}) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const [gridWidth, setGridWidth] = useState(0);
  const stackNutrients =
    (gridWidth || width - HORIZONTAL_PADDING) / fontScale <
    MIN_TWO_COLUMN_WIDTH;
  const accent = useCSSVariable('--color-accent-primary') as string;
  return (
    <View className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm">
      <Pressable onPress={onPressDetails} disabled={!onPressDetails}>
        <DashboardCardHeader
          icon="food"
          tint={accent}
          eyebrow={t('dashboard.nutrientsEyebrow', {
            defaultValue: 'Macros & Micros',
          })}
          title={t('dashboard.nutrients', { defaultValue: 'Nutrients' })}
          right={
            <View className="rounded-full bg-raised border border-border-subtle px-2.5 py-1 flex-row items-center gap-0.5">
              <Text className="text-xs font-semibold text-accent-primary">
                {t('common.details', { defaultValue: 'Details' })}
              </Text>
              <Icon name="chevron-forward" size={13} color={accent} />
            </View>
          }
        />
      </Pressable>
      <View
        testID="dashboard-nutrients-grid"
        className="flex-row flex-wrap justify-between"
        onLayout={({ nativeEvent }) => setGridWidth(nativeEvent.layout.width)}
      >
        {children(stackNutrients ? 'w-full' : undefined)}
      </View>
    </View>
  );
}
