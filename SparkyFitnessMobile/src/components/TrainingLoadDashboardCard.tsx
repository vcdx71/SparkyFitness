import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text, TouchableOpacity, View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { LoadStatus } from '@workspace/shared';

import Icon from './Icon';
import { formatLocalizedNumber } from '../localization';
import { useTrainingLoad } from '../hooks/useTrainingLoad';
import { useFitnessFatigue } from '../hooks/useFitnessFatigue';
import { useAppPreferencesStore } from '../stores/appPreferencesStore';
import type { RootStackParamList, TabParamList } from '../types/navigation';
import { withAlpha } from '../utils/colors';
import { weeklyRecoveryLevel } from '../utils/dailyScoreCopy';

type TrainingLoadDashboardCardNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Dashboard'>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface TrainingLoadDashboardCardProps {
  navigation: TrainingLoadDashboardCardNavigation;
}

const BAR_AREA_HEIGHT = 44;

const STATUS_COLOR: Record<LoadStatus, string> = {
  noData: 'text-text-secondary',
  learning: 'text-text-secondary',
  low: 'text-text-secondary',
  steady: 'text-text-success',
  high: 'text-amber-500',
  spike: 'text-amber-500',
};

/**
 * The Dashboard's short take on training load: this week against the usual,
 * a one-line verdict and the four weekly bars. A tap opens Exercise
 * Statistics, where the full card and its explanation live. Nothing shows
 * until a workout has been logged, so a new account is not given an empty card.
 */
const TrainingLoadDashboardCard: React.FC<TrainingLoadDashboardCardProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const [accentPrimary, exerciseColor] = useCSSVariable([
    '--color-accent-primary',
    '--color-exercise',
  ]) as [string, string];
  const visible = useAppPreferencesStore((s) => s.trainingLoadCardVisible);
  const { load, isError } = useTrainingLoad(visible);
  const { data: fitness } = useFitnessFatigue(visible);
  const readiness = fitness?.readiness;
  const weeklyRecoveryLabel =
    readiness && weeklyRecoveryLevel(t, readiness.level);

  const headerIconColor = exerciseColor || '#10b981';

  // A failed first request leaves no data, and the card would simply vanish.
  // An empty response stays hidden, a failure says so.
  if (!load && isError) {
    return (
      <View
        testID="training-load-dashboard-card-error"
        className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm"
      >
        <View className="flex-row items-center gap-2.5">
          <View
            className="h-8 w-8 rounded-xl items-center justify-center"
            style={{ backgroundColor: withAlpha(headerIconColor, 0.14) }}
          >
            <Icon name="chart-bar" size={16} color={headerIconColor} />
          </View>
          <View>
            <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {t('dashboard.workloadEyebrow', { defaultValue: 'Workload' })}
            </Text>
            <Text className="text-base font-bold text-text-primary leading-tight">
              {t('trainingLoadCard.title', { defaultValue: 'Training Load' })}
            </Text>
          </View>
        </View>
        <Text className="text-text-secondary text-sm mt-2">
          {t('trainingLoadCard.loadFailed', {
            defaultValue: 'Could not load your training load.',
          })}
        </Text>
      </View>
    );
  }
  if (!load || load.status === 'noData') return null;

  const verdict = (() => {
    switch (load.status) {
      case 'learning':
        return t('trainingLoadCard.learning', {
          defaultValue: 'Still learning your normal',
        });
      case 'low':
        return t('trainingLoadCard.low', {
          defaultValue: 'Lighter than usual',
        });
      case 'steady':
        return t('trainingLoadCard.steady', {
          defaultValue: 'In line with your usual',
        });
      case 'high':
        return t('trainingLoadCard.high', {
          defaultValue: 'Higher than usual: keep the next few easy',
        });
      default:
        return t('trainingLoadCard.spike', {
          defaultValue: 'Well above your usual',
        });
    }
  })();
  const peak = Math.max(1, ...load.weeks.map((week) => week.load));

  return (
    <TouchableOpacity
      testID="training-load-dashboard-card"
      onPress={() => navigation.navigate('ExerciseStatistics')}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={t('trainingLoadCard.openA11y', {
        defaultValue: 'Open training load',
      })}
      className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm"
    >
      <View className="flex-row items-center justify-between gap-2 mb-3">
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <View
            className="h-8 w-8 rounded-xl items-center justify-center"
            style={{ backgroundColor: withAlpha(headerIconColor, 0.14) }}
          >
            <Icon name="chart-bar" size={16} color={headerIconColor} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {t('dashboard.workloadEyebrow', { defaultValue: 'Workload' })}
            </Text>
            <Text
              className="text-base font-bold text-text-primary leading-tight"
              numberOfLines={1}
            >
              {t('trainingLoadCard.title', { defaultValue: 'Training Load' })}
            </Text>
          </View>
        </View>
        <View className="rounded-full bg-raised border border-border-subtle px-2.5 py-1 flex-row items-center gap-0.5">
          <Text className="text-xs font-semibold text-accent-primary">
            {t('trainingLoadCard.details', { defaultValue: 'Details' })}
          </Text>
          <Icon name="chevron-forward" size={13} color={accentPrimary} />
        </View>
      </View>
      <View className="flex-row items-center justify-between">
        <View className="flex-1 mr-4">
          <View className="flex-row items-baseline flex-wrap">
            <Text className="text-text-primary text-2xl font-bold tabular-nums">
              {formatLocalizedNumber(load.acute)}
            </Text>
            <Text className="text-text-secondary text-xs ml-1.5 tabular-nums">
              {t('trainingLoadCard.usual', {
                average: formatLocalizedNumber(load.chronic),
                defaultValue: 'this week · usual {{average}}',
              })}
            </Text>
          </View>
          <View className="self-start rounded-full bg-raised border border-border-subtle px-2.5 py-0.5 mt-1.5">
            <Text
              className={`text-xs font-semibold ${STATUS_COLOR[load.status]}`}
            >
              {verdict}
            </Text>
          </View>
          {load.recovery === 'takeRest' ? (
            <Text className="text-text-primary text-sm font-semibold mt-1.5">
              {t('trainingLoadCard.takeRest', {
                defaultValue: 'Take a rest day or an easy session.',
              })}
            </Text>
          ) : load.recovery === 'ready' ? (
            <Text className="text-text-primary text-sm font-semibold mt-1.5">
              {t('trainingLoadCard.ready', {
                defaultValue: 'You are rested and ready.',
              })}
            </Text>
          ) : null}
          {readiness?.score != null && weeklyRecoveryLabel ? (
            <Text
              testID="training-load-dashboard-readiness"
              className="text-text-primary text-xs font-medium mt-1.5 tabular-nums"
            >
              {t('trainingLoadCard.weeklyRecovery', {
                score: formatLocalizedNumber(readiness.score),
                label: weeklyRecoveryLabel,
                defaultValue: '{{score}} · {{label}}',
              })}
            </Text>
          ) : null}
          <Text className="text-text-muted text-xs mt-2 leading-relaxed">
            {t('trainingLoadCard.explain', {
              defaultValue:
                'Adds up how long and how hard your workouts were. Usual is your 4-week average. Bars show the last 4 weeks; green is this week.',
            })}
          </Text>
        </View>
        <View
          className="flex-row items-end"
          style={{ height: BAR_AREA_HEIGHT, width: 78, gap: 5 }}
        >
          {load.weeks.map((week, index) => (
            <View
              key={week.start}
              testID="training-load-dashboard-bar"
              className={`flex-1 rounded-t-md ${
                index === load.weeks.length - 1
                  ? 'bg-exercise'
                  : 'bg-progress-track'
              }`}
              style={{
                height: Math.max(
                  4,
                  Math.round((week.load / peak) * BAR_AREA_HEIGHT)
                ),
              }}
            />
          ))}
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default TrainingLoadDashboardCard;
