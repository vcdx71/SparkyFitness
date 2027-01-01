import React from 'react';
import ShareRow from '../components/share/ShareRow';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';

import { isShownByFeature } from '@workspace/shared';

import {
  REPORT_FEATURES,
  REPORT_KEYS,
  type ReportKey,
} from '../constants/reports';
import { useAppPreferencesStore } from '../stores/appPreferencesStore';
import { resolveKeyOrder } from '../utils/reorderUtils';
import { useScreenHeader } from '../hooks/useScreenHeader';
import { useMobileFeatures } from '../hooks/useMobileFeatures';
import { useServerConnection } from '../hooks/useServerConnection';
import ReportScreenLayout from '../components/reports/ReportScreenLayout';
import WeeklyReportSection from '../components/reports/WeeklyReportSection';
import FeaturesOffNotice from '../components/FeaturesOffNotice';
import Icon, { type IconName } from '../components/Icon';
import { withAlpha } from '../utils/colors';
import type { RootStackScreenProps } from '../types/navigation';

type ReportsScreenProps = RootStackScreenProps<'Reports'>;

type ReportLink = {
  key: ReportKey;
  icon: IconName;
  color: string;
  title: string;
  subtitle: string;
  onPress: () => void;
};

const ReportsScreen: React.FC<ReportsScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const [
    accentPrimary,
    textMuted,
    caloriesColor,
    hydrationColor,
    catOrange,
    catViolet,
    catBlue,
    catPink,
    catTeal,
    catSlate,
  ] = useCSSVariable([
    '--color-accent-primary',
    '--color-text-muted',
    '--color-calories',
    '--color-hydration',
    '--color-cat-orange',
    '--color-cat-violet',
    '--color-cat-blue',
    '--color-cat-pink',
    '--color-cat-teal',
    '--color-cat-slate',
  ]) as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];

  const header = useScreenHeader({
    title: t('reports.title', { defaultValue: 'Reports' }),
    left: { kind: 'back' },
    right: {
      kind: 'icon',
      sfSymbol: 'slider.horizontal.3',
      ionicon: 'options-outline',
      accessibilityLabel: t('reports.customize', {
        defaultValue: 'Customize reports',
      }),
      onPress: () => navigation.navigate('ReportsSettings'),
    },
  });

  const reportOrder = useAppPreferencesStore((s) => s.reportOrder);
  const hiddenReports = useAppPreferencesStore((s) => s.hiddenReports);
  const { isEnabled: isFeatureOn } = useMobileFeatures();
  const { isConnected } = useServerConnection();

  const links: ReportLink[] = [
    {
      key: 'nutrition',
      icon: 'food',
      color: caloriesColor,
      title: t('reports.nutrition', { defaultValue: 'Nutrition' }),
      subtitle: t('reports.nutritionSubtitle', {
        defaultValue: 'Calories, macros and daily averages',
      }),
      onPress: () => navigation.navigate('NutritionReport'),
    },
    {
      key: 'hydration',
      icon: 'water',
      color: hydrationColor,
      title: t('reports.hydration', { defaultValue: 'Hydration' }),
      subtitle: t('reports.hydrationSubtitle', {
        defaultValue: 'Daily water, goal streaks and best days',
      }),
      onPress: () => navigation.navigate('HydrationReport'),
    },
    {
      key: 'substances',
      icon: 'chart-bar',
      color: catOrange,
      title: t('reports.substances', { defaultValue: 'Caffeine and alcohol' }),
      subtitle: t('reports.substancesSubtitle', {
        defaultValue: 'Daily caffeine, alcohol totals and week by week',
      }),
      onPress: () => navigation.navigate('SubstancesReport'),
    },
    {
      key: 'sleep',
      icon: 'sleep-bedtime',
      color: catViolet,
      title: t('reports.sleepAnalytics', { defaultValue: 'Sleep analytics' }),
      subtitle: t('reports.sleepAnalyticsSubtitle', {
        defaultValue: 'Stages, HRV, SpO2, respiration, stress and body battery',
      }),
      onPress: () => navigation.navigate('SleepAnalytics'),
    },
    {
      key: 'measurements',
      icon: 'measurements',
      color: catBlue,
      title: t('reports.measurements', { defaultValue: 'Measurements' }),
      subtitle: t('reports.measurementsSubtitle', {
        defaultValue: 'Weight, body composition, tape measurements and steps',
      }),
      onPress: () => navigation.navigate('MeasurementsReport'),
    },
    {
      key: 'mood',
      icon: 'heart-rate',
      color: catPink,
      title: t('reports.mood', { defaultValue: 'Mood' }),
      subtitle: t('reports.moodSubtitle', {
        defaultValue: 'Mood history and most logged moods',
      }),
      onPress: () => navigation.navigate('MoodReport'),
    },
    {
      key: 'exercise',
      icon: 'workout-settings',
      color: accentPrimary,
      title: t('reports.exercise', { defaultValue: 'Exercise' }),
      subtitle: t('reports.exerciseSubtitle', {
        defaultValue: 'Sets per muscle, body heat map and cardio sessions',
      }),
      onPress: () => navigation.navigate('ExerciseStatistics'),
    },
    {
      key: 'heartRate',
      icon: 'heart-rate',
      color: catPink,
      title: t('reports.heartRate', { defaultValue: 'Heart Rate' }),
      subtitle: t('reports.heartRateSubtitle', {
        defaultValue: 'Resting HR trends and zone distribution',
      }),
      onPress: () => navigation.navigate('HeartRateReport'),
    },
    {
      key: 'oralCare',
      icon: 'oral-care',
      color: catTeal,
      title: t('reports.oralCare', { defaultValue: 'Oral care' }),
      subtitle: t('reports.oralCareSubtitle', {
        defaultValue: 'Brushing against your goal, streaks and time',
      }),
      onPress: () => navigation.navigate('OralCareReport'),
    },
    {
      key: 'bowel',
      icon: 'bowel',
      color: catTeal,
      title: t('reports.bowel', { defaultValue: 'Bowel movements' }),
      subtitle: t('reports.bowelSubtitle', {
        defaultValue: 'How often, what consistency and when',
      }),
      onPress: () => navigation.navigate('BowelReport'),
    },
    {
      key: 'compare',
      icon: 'swap-vertical',
      color: catBlue,
      title: t('reports.compare', { defaultValue: 'Compare' }),
      subtitle: t('reports.compareSubtitle', {
        defaultValue: 'How two things move together',
      }),
      onPress: () => navigation.navigate('CompareReport'),
    },
    {
      key: 'custom',
      icon: 'chart-bar',
      color: catSlate,
      title: t('reports.custom', { defaultValue: 'Custom charts' }),
      subtitle: t('reports.customSubtitle', {
        defaultValue: 'Charts you built on the web',
      }),
      onPress: () => navigation.navigate('CustomReports'),
    },
  ];

  // A report of a feature turned off in Settings → Features is left out, as
  // a report the person hid is.
  const visibleLinks = resolveKeyOrder(reportOrder, REPORT_KEYS)
    .filter(
      (key) =>
        !hiddenReports.includes(key) &&
        isShownByFeature(REPORT_FEATURES[key], isFeatureOn)
    )
    .map((key) => links.find((link) => link.key === key))
    .filter((link): link is ReportLink => link !== undefined);

  return (
    <ReportScreenLayout header={header}>
      <WeeklyReportSection navigation={navigation} />

      <Text className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-2.5 ml-1">
        {t('reports.detailedReports', { defaultValue: 'Detailed reports' })}
      </Text>

      {/* Customize Reports keeps one report shown, so the list is empty only
          when the reports left were of features turned off since. */}
      {visibleLinks.length === 0 && (
        <FeaturesOffNotice
          onManage={
            isConnected
              ? () => navigation.navigate('FeatureSettings')
              : undefined
          }
        />
      )}
      {/* Not one of the reorderable reports: it is there all year. */}
      <Pressable
        testID="year-in-review-link"
        className="bg-surface border border-border-subtle rounded-2xl px-4 py-3.5 mb-4 flex-row items-center shadow-sm"
        onPress={() => navigation.navigate('YearInReview')}
        style={({ pressed }) => (pressed ? { opacity: 0.7 } : null)}
      >
        <View
          className="h-10 w-10 rounded-xl items-center justify-center mr-3"
          style={{ backgroundColor: withAlpha(accentPrimary, 0.14) }}
        >
          <Icon name="sparkles" size={20} color={accentPrimary} />
        </View>
        <Text className="flex-1 mr-3 text-base font-semibold text-text-primary">
          {t('yearInReview.open', { defaultValue: 'Year in Review' })}
        </Text>
        <Icon name="chevron-forward" size={18} color={textMuted} />
      </Pressable>
      <View className="bg-surface border border-border-subtle rounded-2xl overflow-hidden shadow-sm">
        {visibleLinks.map((link, index) => (
          <Pressable
            key={link.key}
            testID={`reports-link-${link.key}`}
            className={`px-4 py-3.5 flex-row items-center ${
              index > 0 ? 'border-t border-border-subtle' : ''
            }`}
            onPress={link.onPress}
            style={({ pressed }) => (pressed ? { opacity: 0.7 } : null)}
          >
            <View
              className="h-10 w-10 rounded-xl items-center justify-center mr-3 shrink-0"
              style={{ backgroundColor: withAlpha(link.color, 0.14) }}
            >
              <Icon name={link.icon} size={20} color={link.color} />
            </View>
            <View className="flex-1 mr-3">
              <Text className="text-base font-semibold text-text-primary">
                {link.title}
              </Text>
              <Text className="text-sm text-text-secondary mt-0.5">
                {link.subtitle}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color={textMuted} />
          </Pressable>
        ))}
      </View>
      <ShareRow
        request={{ kind: 'week' }}
        label={t('share.shareWeek', { defaultValue: 'Share my week' })}
      />
      <ShareRow
        request={{ kind: 'progress' }}
        label={t('share.shareProgress', { defaultValue: 'Share my progress' })}
      />
    </ReportScreenLayout>
  );
};

export default ReportsScreen;
