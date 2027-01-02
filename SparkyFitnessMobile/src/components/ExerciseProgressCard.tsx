import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useDerivedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { useCSSVariable } from 'uniwind';
import {
  energyFromKcal,
  entryCaloriesCounted,
  sourceDisplayName,
  type ExerciseSessionResponse,
} from '@workspace/shared';
import Icon from './Icon';
import { useEnergyUnit } from '../hooks/useEnergyUnit';
import { withAlpha } from '../utils/colors';
import { energyUnitLabel, formatEnergyNumber } from '../utils/energyUnit';

interface ProgressBarProps {
  label: string;
  current: number;
  goal: number;
  unit: string;
  color: string;
  trackColor: string;
}

const ProgressBar: React.FC<ProgressBarProps> = ({
  label,
  current,
  goal,
  unit,
  color,
  trackColor,
}) => {
  const [barWidth, setBarWidth] = useState(0);
  const barHeight = 6;
  const borderRadius = 3;
  const progress = goal > 0 ? current / goal : current > 0 ? 1 : 0;
  const showBar = goal > 0 || current > 0;

  const animatedProgress = useSharedValue(0);

  // Replay the 0 -> progress entrance animation while the screen is focused.
  // Driven by useIsFocused()+useEffect (rather than useFocusEffect) so the
  // shared-value write lives in a real effect that React's compiler can
  // optimize around.
  const isFocused = useIsFocused();
  useEffect(() => {
    if (!isFocused) return;
    animatedProgress.value = 0;
    animatedProgress.value = withTiming(progress, {
      duration: 500,
      easing: Easing.out(Easing.cubic),
    });
  }, [isFocused, progress, animatedProgress]);

  const fillWidth = useDerivedValue(() => {
    const p = animatedProgress.value;
    if (p <= 0 || barWidth <= 0) return 0;
    return p > 1 ? barWidth / p : barWidth * p;
  }, [barWidth]);

  const overflowX = useDerivedValue(() => {
    const p = animatedProgress.value;
    if (p <= 1 || barWidth <= 0) return barWidth;
    return barWidth / p + 2;
  }, [barWidth]);

  const overflowWidth = useDerivedValue(() => {
    const p = animatedProgress.value;
    if (p <= 1 || barWidth <= 0) return 0;
    const gapStart = barWidth / p + 2;
    return Math.max(0, barWidth - gapStart);
  }, [barWidth]);

  const fillStyle = useAnimatedStyle(() => ({
    width: fillWidth.value,
  }));

  const overflowStyle = useAnimatedStyle(() => ({
    left: overflowX.value,
    width: overflowWidth.value,
  }));

  return (
    <View>
      <View className="flex-row justify-between items-center mb-1.5">
        <Text className="text-sm font-medium text-text-secondary">{label}</Text>
        <Text className="text-sm font-semibold tabular-nums text-text-primary">
          {goal > 0
            ? `${Math.round(current)} / ${Math.round(goal)} ${unit}`
            : `${Math.round(current)} ${unit}`}
        </Text>
      </View>
      {showBar && (
        <View
          className="h-1.5"
          onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
        >
          {barWidth > 0 && (
            <View
              style={{
                width: barWidth,
                height: barHeight,
                borderRadius,
                overflow: 'hidden',
                backgroundColor: trackColor,
              }}
            >
              <Animated.View
                style={[
                  {
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    height: barHeight,
                    backgroundColor: color,
                  },
                  fillStyle,
                ]}
              />
              <Animated.View
                style={[
                  {
                    position: 'absolute',
                    top: 0,
                    height: barHeight,
                    backgroundColor: color,
                    opacity: 0.65,
                  },
                  overflowStyle,
                ]}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
};

interface ExerciseProgressCardProps {
  exerciseMinutes: number;
  exerciseMinutesGoal: number;
  exerciseCalories: number;
  exerciseCaloriesGoal: number;
  /** Logged sessions for the day; rendered as Web-style session cards when present. */
  sessions?: readonly ExerciseSessionResponse[];
  /** Opens exercise statistics from the card's header. */
  onPressDetails?: () => void;
}

const ExerciseProgressCard: React.FC<ExerciseProgressCardProps> = ({
  exerciseMinutes,
  exerciseMinutesGoal,
  exerciseCalories,
  exerciseCaloriesGoal,
  sessions,
  onPressDetails,
}) => {
  const { t } = useTranslation();
  const energyUnit = useEnergyUnit();
  const [exerciseColor, trackColor, accentColor] = useCSSVariable([
    '--color-exercise',
    '--color-progress-track',
    '--color-accent-primary',
  ]) as [string, string, string];

  const { loggedSessions, hiddenSessionsCount } = useMemo(() => {
    if (!sessions || sessions.length === 0) {
      return { loggedSessions: [], hiddenSessionsCount: 0 };
    }
    const list: {
      id: string;
      title: string;
      meta: string;
      kcal: number;
    }[] = [];
    for (const item of sessions) {
      if (item.type === 'preset') {
        const exercises = item.exercises ?? [];
        const kcal = exercises.reduce(
          (acc, entry) => acc + Number(entryCaloriesCounted(entry)),
          0
        );
        list.push({
          id: item.id,
          title:
            item.name ||
            t('dashboard.workoutSession', { defaultValue: 'Workout Session' }),
          meta: t('dashboard.exerciseCount', {
            defaultValue: '{{count}} exercises',
            defaultValue_one: '{{count}} exercise',
            count: exercises.length,
          }),
          kcal,
        });
      } else {
        const name = item.exercise_snapshot?.name || item.name || '';
        if (name === 'Active Calories') continue;
        const kcal = Number(entryCaloriesCounted(item));
        const mins =
          item.duration_minutes != null && item.duration_minutes > 0
            ? `${Math.round(item.duration_minutes)} min`
            : null;
        const src = item.source ? sourceDisplayName(item.source) : null;
        list.push({
          id: item.id,
          title: name || t('dashboard.exercise', { defaultValue: 'Exercise' }),
          meta: [src, mins].filter(Boolean).join(' · '),
          kcal,
        });
      }
    }
    return {
      loggedSessions: list.slice(0, 3),
      hiddenSessionsCount: Math.max(0, list.length - 3),
    };
  }, [sessions, t]);

  const hasGoals = exerciseMinutesGoal > 0 || exerciseCaloriesGoal > 0;
  const hasEntries =
    exerciseMinutes > 0 || exerciseCalories > 0 || loggedSessions.length > 0;
  const showBars = hasGoals || exerciseMinutes > 0 || exerciseCalories > 0;
  const unitLabel = energyUnitLabel(energyUnit, t);
  const roseTint = '#f43f5e';

  return (
    <View className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm">
      <Pressable
        onPress={onPressDetails}
        disabled={!onPressDetails}
        accessibilityRole={onPressDetails ? 'button' : undefined}
        className="flex-row justify-between items-center gap-2 mb-3.5"
      >
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <View
            className="h-8 w-8 rounded-xl items-center justify-center"
            style={{
              backgroundColor: withAlpha(roseTint, 0.15),
            }}
          >
            <Icon name="exercise-weights" size={16} color={roseTint} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {t('dashboard.trainingEyebrow', {
                defaultValue: 'Training & Activity',
              })}
            </Text>
            <Text
              className="text-base font-bold text-text-primary leading-tight"
              numberOfLines={1}
            >
              {loggedSessions.length > 0
                ? t('dashboard.todaysSessions', {
                    defaultValue: "Today's Sessions",
                  })
                : t('dashboard.exercise', { defaultValue: 'Exercise' })}
            </Text>
          </View>
        </View>
        {onPressDetails ? (
          <View className="rounded-full bg-raised border border-border-subtle px-2.5 py-1 flex-row items-center gap-0.5">
            <Text className="text-xs font-semibold text-accent-primary">
              {t('dashboard.exerciseStatistics', {
                defaultValue: 'Statistics',
              })}
            </Text>
            <Icon name="chevron-forward" size={13} color={accentColor} />
          </View>
        ) : null}
      </Pressable>

      {loggedSessions.length > 0 ? (
        <View className="gap-2">
          {loggedSessions.map((session) => (
            <Pressable
              key={session.id}
              onPress={onPressDetails}
              disabled={!onPressDetails}
              className="flex-row items-center justify-between gap-2.5 rounded-xl border border-border-subtle bg-raised px-3 py-2.5"
              style={({ pressed }) =>
                pressed && onPressDetails ? { opacity: 0.7 } : null
              }
            >
              <View className="min-w-0 flex-1">
                <Text
                  className="text-sm font-semibold text-text-primary"
                  numberOfLines={1}
                >
                  {session.title}
                </Text>
                {session.meta ? (
                  <Text
                    className="text-xs text-text-muted mt-0.5"
                    numberOfLines={1}
                  >
                    {session.meta}
                  </Text>
                ) : null}
              </View>
              {session.kcal > 0 ? (
                <View
                  className="rounded-full px-2.5 py-0.5"
                  style={{
                    backgroundColor: withAlpha('#10b981', 0.16),
                  }}
                >
                  <Text
                    className="text-xs font-semibold tabular-nums"
                    style={{ color: '#10b981' }}
                  >
                    {formatEnergyNumber(session.kcal, energyUnit)} {unitLabel}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ))}
          {hiddenSessionsCount > 0 ? (
            <Pressable
              onPress={onPressDetails}
              disabled={!onPressDetails}
              className="self-end px-2 py-0.5"
            >
              <Text className="text-xs font-semibold text-accent-primary">
                {t('dashboard.moreSessions', {
                  defaultValue: '+{{count}} more',
                  defaultValue_one: '+{{count}} more',
                  defaultValue_other: '+{{count}} more',
                  count: hiddenSessionsCount,
                })}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {showBars ? (
        <View
          className={
            loggedSessions.length > 0
              ? 'mt-3.5 pt-3 border-t border-border-subtle'
              : undefined
          }
        >
          <ProgressBar
            label={t('dashboard.minutes', { defaultValue: 'Minutes' })}
            current={exerciseMinutes}
            goal={exerciseMinutesGoal}
            unit="min"
            color={exerciseColor || '#10b981'}
            trackColor={trackColor}
          />
          <View className="h-3.5" />
          <ProgressBar
            label={t('dashboard.calories', { defaultValue: 'Calories' })}
            current={energyFromKcal(exerciseCalories, energyUnit)}
            goal={energyFromKcal(exerciseCaloriesGoal, energyUnit)}
            unit={unitLabel}
            color={accentColor || '#3b82f6'}
            trackColor={trackColor}
          />
        </View>
      ) : !hasEntries ? (
        <Text className="text-sm text-text-secondary text-center py-2">
          {t('dashboard.noExerciseEntries', {
            defaultValue: 'No exercise entries yet',
          })}
        </Text>
      ) : null}
    </View>
  );
};

export default ExerciseProgressCard;
