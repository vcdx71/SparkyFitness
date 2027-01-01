import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAchievementFormat } from '../../hooks/useAchievementFormat';
import {
  useAchievements,
  useAchievementsStatus,
} from '../../hooks/useAchievements';
import type { RootStackParamList, TabParamList } from '../../types/navigation';
import { rankName } from '../../utils/achievementCopy';
import DashboardCardHeader from '../DashboardCardHeader';
import LevelRing from './LevelRing';

interface AchievementsCardProps {
  navigation: CompositeNavigationProp<
    BottomTabNavigationProp<TabParamList, 'Dashboard'>,
    NativeStackNavigationProp<RootStackParamList>
  >;
}

/** Level, today's XP and this week; the whole card opens the screen. */
const AchievementsCard: React.FC<AchievementsCardProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const format = useAchievementFormat();
  const { isAvailable } = useAchievementsStatus();
  const { data } = useAchievements({ enabled: isAvailable, poll: true });
  if (!isAvailable || !data) return null;

  const { level, today, week, streak } = data;
  return (
    <Pressable
      className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm"
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      onPress={() => navigation.navigate('Achievements')}
      accessibilityRole="button"
      testID="achievements-card"
    >
      <DashboardCardHeader
        icon="medal"
        tint="#f59e0b"
        eyebrow={t('dashboard.progressEyebrow', { defaultValue: 'Progress' })}
        title={t('achievements.title', { defaultValue: 'Achievements' })}
        showChevron
      />
      <View className="flex-row items-center gap-4">
        <LevelRing overview={data} size={72} />
        <View className="flex-1">
          <Text className="text-lg font-semibold text-text-primary">
            {rankName(t, level.rank)}
          </Text>
          <Text className="text-sm text-text-primary">
            {t('achievements.card.today', {
              defaultValue: '{{xp}} XP today',
              xp: format.number(today.xp + today.quest_xp),
            })}
          </Text>
          {week.quests.length > 0 ? (
            <Text className="text-sm text-text-secondary">
              {t('achievements.card.quests', {
                defaultValue: '{{done}} of {{total}} weekly quests',
                done: week.quests.filter((q) => q.completedOn !== null).length,
                total: week.quests.length,
              })}
            </Text>
          ) : null}
          {streak.weeks > 0 ? (
            <Text className="text-sm text-text-secondary">
              {t('achievements.card.streak', {
                count: streak.weeks,
                defaultValue: '{{count}} active weeks in a row',
                defaultValue_one: '{{count}} active week',
                defaultValue_other: '{{count}} active weeks in a row',
              })}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
};

export default AchievementsCard;
