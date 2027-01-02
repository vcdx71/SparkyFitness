import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useCSSVariable } from 'uniwind';

import Icon from './Icon';
import DoseRow from './medications/DoseRow';
import {
  useMedications,
  useMedicationEntries,
  useLogDose,
} from '../hooks/useMedications';
import { usePreferences } from '../hooks/usePreferences';
import { useDiaryDateStore } from '../stores/diaryDateStore';
import { getDueDosesForDate } from '@workspace/shared';
import { getDeviceTimezone } from '../utils/dateUtils';
import type { DashboardNavigation } from './dashboard/cards/defineDashboardCard';
import { withAlpha } from '../utils/colors';
import { formatLocalizedTimeOfDay } from '../utils/medicationScheduleLocalization';

import { medicationDoseSubtitle } from '../utils/medicationLocalization';
import {
  doseSlotStatus,
  groupDosesByTime,
  type TimeGroup,
} from '../utils/medications';
import { selectPrnMedications } from '../utils/medicationAdherence';

interface MedicationsCardProps {
  navigation: DashboardNavigation;
}

const MedicationsCard: React.FC<MedicationsCardProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const { preferences } = usePreferences();
  const selectedDate = useDiaryDateStore((s) => s.selectedDate);

  const { data: medications, isLoading: isLoadingMeds } = useMedications({
    activeOnly: true,
  });
  const { data: entries, isLoading: isLoadingEntries } = useMedicationEntries({
    fromDate: selectedDate,
    toDate: selectedDate,
  });
  const {
    entryForDue,
    logDose,
    toggleTaken,
    logDosesBatch,
    logPrn,
    isSlotInFlight,
  } = useLogDose(selectedDate, entries, medications);

  const [accentPrimary, textMuted] = useCSSVariable([
    '--color-accent-primary',
    '--color-text-muted',
  ]) as [string, string];
  const [busyTime, setBusyTime] = useState<string | null>(null);
  const [expandedOverrides, setExpandedOverrides] = useState<
    Record<string, boolean>
  >({});

  const toggleGroupExpanded = useCallback(
    (overrideKey: string, currentExpanded: boolean) => {
      setExpandedOverrides((prev) => ({
        ...prev,
        [overrideKey]: !currentExpanded,
      }));
    },
    []
  );

  const groups = useMemo<TimeGroup[]>(() => {
    if (!medications) return [];
    return groupDosesByTime(
      getDueDosesForDate(medications, selectedDate, getDeviceTimezone()),
      entryForDue
    );
  }, [medications, selectedDate, entryForDue]);

  const prnMeds = useMemo(
    () => selectPrnMedications(medications ?? []),
    [medications]
  );

  const markAll = useCallback(
    async (group: TimeGroup) => {
      setBusyTime(group.time ?? 'no-time');
      try {
        await logDosesBatch(group.pending, 'taken');
      } finally {
        setBusyTime(null);
      }
    },
    [logDosesBatch]
  );

  const { takenTotal, scheduledTotal } = useMemo(() => {
    let total = 0;
    let taken = 0;
    for (const group of groups) {
      for (const due of group.dues) {
        total += 1;
        if (doseSlotStatus(entryForDue(due)) === 'taken') {
          taken += 1;
        }
      }
    }
    return { takenTotal: taken, scheduledTotal: total };
  }, [groups, entryForDue]);

  const amberTint = '#f59e0b';

  if (isLoadingMeds || isLoadingEntries) {
    return (
      <View className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5">
            <View
              className="h-8 w-8 rounded-xl items-center justify-center"
              style={{ backgroundColor: withAlpha(amberTint, 0.15) }}
            >
              <Icon name="medication" size={16} color={amberTint} />
            </View>
            <Text className="text-base font-bold text-text-primary">
              {t('medications.card.title', { defaultValue: 'Medications' })}
            </Text>
          </View>
          <ActivityIndicator size="small" color={accentPrimary} />
        </View>
      </View>
    );
  }

  if (groups.length === 0 && prnMeds.length === 0) return null;

  const eyebrowText =
    scheduledTotal > 0
      ? t('medications.card.progressEyebrow', {
          defaultValue: '{{taken}} of {{total}} taken',
          taken: takenTotal,
          total: scheduledTotal,
        })
      : t('medications.card.scheduleEyebrow', {
          defaultValue: 'Schedule',
        });

  return (
    <MedicationsCardFrame
      eyebrow={eyebrowText}
      onPress={() => navigation.navigate('MedicationsList')}
    >
      <View className="gap-2">
        {groups.map((group) => {
          const pendingCount = group.pending.length;
          const totalCount = group.dues.length;
          const groupTakenCount = group.dues.filter(
            (due) => doseSlotStatus(entryForDue(due)) === 'taken'
          ).length;
          const groupSkippedCount = group.dues.filter(
            (due) => doseSlotStatus(entryForDue(due)) === 'skipped'
          ).length;
          const allTaken = groupTakenCount === totalCount && totalCount > 0;
          const allSettledWithSkips =
            !allTaken && pendingCount === 0 && groupSkippedCount > 0;
          const timeLabel =
            group.time != null
              ? formatLocalizedTimeOfDay(
                  group.time,
                  undefined,
                  preferences?.time_format
                )
              : t('medications.timeGroups.noTime', {
                  defaultValue: 'No set time',
                });
          const groupKey = group.time ?? 'no-time';
          const overrideKey = `${selectedDate}:${groupKey}`;
          const defaultExpanded = pendingCount > 0 && totalCount <= 3;
          const isExpanded = expandedOverrides[overrideKey] ?? defaultExpanded;
          // A dose of this group being written by another surface makes the
          // group's batch inert until that write reconciles.
          const anySlotInFlight = group.pending.some((due) =>
            isSlotInFlight(due)
          );
          return (
            <View key={groupKey}>
              <Pressable
                onPress={() => toggleGroupExpanded(overrideKey, isExpanded)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isExpanded }}
                accessibilityLabel={
                  isExpanded
                    ? t('medications.timeGroups.collapseA11y', {
                        defaultValue: 'Collapse {{time}} doses',
                        time: timeLabel,
                      })
                    : t('medications.timeGroups.expandA11y', {
                        defaultValue: 'Expand {{time}} doses',
                        time: timeLabel,
                      })
                }
                testID={`dashboard-time-group-toggle-${groupKey}`}
                className={`flex-row items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                  allTaken || allSettledWithSkips
                    ? ''
                    : 'bg-raised border-border-subtle'
                }`}
                style={
                  allTaken
                    ? {
                        backgroundColor: withAlpha('#10b981', 0.08),
                        borderColor: withAlpha('#10b981', 0.3),
                      }
                    : allSettledWithSkips
                      ? {
                          backgroundColor: withAlpha('#f59e0b', 0.08),
                          borderColor: withAlpha('#f59e0b', 0.3),
                        }
                      : undefined
                }
              >
                <View className="flex-1 min-w-0">
                  <View className="flex-row items-center flex-wrap gap-2">
                    <Text
                      className="text-sm font-bold text-text-primary"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {timeLabel}
                    </Text>
                    {allTaken ? (
                      <View
                        className="flex-row items-center gap-1 rounded-full px-2 py-0.5"
                        style={{
                          backgroundColor: withAlpha('#10b981', 0.16),
                        }}
                      >
                        <Icon name="checkmark" size={11} color="#10b981" />
                        <Text
                          className="text-[11px] font-semibold tabular-nums"
                          style={{ color: '#10b981' }}
                        >
                          {t('medications.timeGroups.takenRatio', {
                            defaultValue: '{{taken}}/{{total}} taken',
                            taken: groupTakenCount,
                            total: totalCount,
                          })}
                        </Text>
                      </View>
                    ) : allSettledWithSkips ? (
                      <View
                        className="flex-row items-center gap-1 rounded-full px-2 py-0.5"
                        style={{
                          backgroundColor: withAlpha('#f59e0b', 0.16),
                        }}
                      >
                        <Text
                          className="text-[11px] font-semibold tabular-nums"
                          style={{ color: '#d97706' }}
                        >
                          {t('medications.timeGroups.takenAndSkippedRatio', {
                            defaultValue:
                              '{{taken}}/{{total}} taken · {{skipped}} skipped',
                            taken: groupTakenCount,
                            total: totalCount,
                            skipped: groupSkippedCount,
                          })}
                        </Text>
                      </View>
                    ) : groupTakenCount > 0 || groupSkippedCount > 0 ? (
                      <Text className="text-[11px] font-medium text-text-muted tabular-nums">
                        {groupSkippedCount > 0
                          ? t('medications.timeGroups.takenAndSkippedRatio', {
                              defaultValue:
                                '{{taken}}/{{total}} taken · {{skipped}} skipped',
                              taken: groupTakenCount,
                              total: totalCount,
                              skipped: groupSkippedCount,
                            })
                          : t('medications.timeGroups.takenRatio', {
                              defaultValue: '{{taken}}/{{total}} taken',
                              taken: groupTakenCount,
                              total: totalCount,
                            })}
                      </Text>
                    ) : null}
                  </View>
                  {pendingCount > 0 && (
                    <Text className="text-xs text-text-muted mt-0.5">
                      {t('medications.timeGroups.pendingCount', {
                        defaultValue: '{{count}} doses pending',
                        defaultValue_one: '{{count}} dose pending',
                        count: pendingCount,
                      })}
                    </Text>
                  )}
                </View>

                <View className="flex-row items-center gap-2">
                  {/* An entry read that failed leaves the history unknown: the
                      batch must not offer on a guess that every dose is pending. */}
                  {pendingCount > 0 && entries !== undefined && (
                    <TouchableOpacity
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        void markAll(group);
                      }}
                      disabled={busyTime !== null || anySlotInFlight}
                      activeOpacity={0.6}
                      accessibilityRole="button"
                      accessibilityLabel={
                        group.time != null
                          ? t('medications.timeGroups.markAllA11y', {
                              defaultValue:
                                'Mark all {{count}} doses at {{time}} as taken',
                              defaultValue_one:
                                'Mark all {{count}} dose at {{time}} as taken',
                              count: pendingCount,
                              time: timeLabel,
                            })
                          : t('medications.timeGroups.markAllNoTimeA11y', {
                              defaultValue:
                                'Mark all {{count}} doses with no set time as taken',
                              defaultValue_one:
                                'Mark all {{count}} dose with no set time as taken',
                              count: pendingCount,
                            })
                      }
                      className="rounded-full border border-border-subtle bg-surface px-2.5 py-1"
                      testID={`dashboard-time-group-mark-all-${groupKey}`}
                    >
                      {busyTime === groupKey ? (
                        <ActivityIndicator size="small" color={accentPrimary} />
                      ) : (
                        <Text
                          className="text-xs font-semibold"
                          style={{ color: accentPrimary }}
                        >
                          {t('medications.timeGroups.markAll', {
                            defaultValue: 'Mark all as taken',
                          })}
                        </Text>
                      )}
                    </TouchableOpacity>
                  )}
                  <Icon
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={
                      allTaken
                        ? '#10b981'
                        : allSettledWithSkips
                          ? '#d97706'
                          : textMuted || '#94a3b8'
                    }
                  />
                </View>
              </Pressable>

              {isExpanded ? (
                <View className="mt-1">
                  {group.dues.map((due) => {
                    const med = due.medication;
                    const subtitle = medicationDoseSubtitle(
                      med,
                      due.schedule,
                      t
                    );
                    return (
                      <DoseRow
                        key={`${med.id}-${due.schedule.id}`}
                        kind="scheduled"
                        status={doseSlotStatus(entryForDue(due))}
                        onToggle={() => toggleTaken(due)}
                        onTake={() => logDose(due, 'taken')}
                        onSkip={() => logDose(due, 'skipped')}
                        disabled={isSlotInFlight(due)}
                        title={med.name}
                        subtitle={subtitle}
                        onPress={() =>
                          navigation.navigate('MedicationDetail', {
                            medicationId: med.id,
                          })
                        }
                      />
                    );
                  })}
                </View>
              ) : null}
            </View>
          );
        })}

        {/* As-needed medications have no time: without their own header they read
            as pending doses of the last time group that its batch left out. */}
        {prnMeds.length > 0
          ? (() => {
              const prnKey = `${selectedDate}:as-needed`;
              const prnExpanded =
                expandedOverrides[prnKey] ?? prnMeds.length <= 3;
              const prnLabel = t('medications.today.asNeeded', {
                defaultValue: 'As needed',
              });
              const prnLoggedToday =
                entries?.filter(
                  (e) =>
                    e.status === 'prn_taken' && e.entry_date === selectedDate
                ).length ?? 0;
              return (
                <View>
                  <Pressable
                    onPress={() => toggleGroupExpanded(prnKey, prnExpanded)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: prnExpanded }}
                    accessibilityLabel={
                      prnExpanded
                        ? t('medications.timeGroups.collapseA11y', {
                            defaultValue: 'Collapse {{time}} doses',
                            time: prnLabel,
                          })
                        : t('medications.timeGroups.expandA11y', {
                            defaultValue: 'Expand {{time}} doses',
                            time: prnLabel,
                          })
                    }
                    testID="dashboard-time-group-toggle-as-needed"
                    className="flex-row items-center justify-between gap-2 rounded-xl border border-border-subtle bg-raised px-3 py-2.5"
                  >
                    <View className="flex-row items-center gap-2">
                      <Text className="text-sm font-bold text-text-primary">
                        {prnLabel}
                      </Text>
                      <Text className="text-[11px] font-medium text-text-muted tabular-nums">
                        {prnLoggedToday > 0
                          ? t('medications.timeGroups.prnLoggedSummary', {
                              defaultValue: '{{logged}} logged · {{total}}',
                              logged: prnLoggedToday,
                              total: prnMeds.length,
                            })
                          : prnMeds.length}
                      </Text>
                    </View>
                    <Icon
                      name={prnExpanded ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={textMuted || '#94a3b8'}
                    />
                  </Pressable>
                  {prnExpanded ? (
                    <View className="mt-1">
                      {prnMeds.map((med) => {
                        const prnCount =
                          entries?.filter(
                            (e) =>
                              e.medication_id === med.id &&
                              e.status === 'prn_taken' &&
                              e.entry_date === selectedDate
                          ).length ?? 0;
                        const subtitle = medicationDoseSubtitle(
                          med,
                          undefined,
                          t
                        );
                        return (
                          <DoseRow
                            key={med.id}
                            kind="prn"
                            count={prnCount}
                            onLog={() => logPrn(med)}
                            title={med.name}
                            subtitle={subtitle}
                            onPress={() =>
                              navigation.navigate('MedicationDetail', {
                                medicationId: med.id,
                              })
                            }
                          />
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              );
            })()
          : null}
      </View>
    </MedicationsCardFrame>
  );
};

export function MedicationsCardFrame({
  children,
  onPress,
  eyebrow,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  eyebrow?: string;
}) {
  const { t } = useTranslation();
  const accentPrimary = useCSSVariable('--color-accent-primary') as string;
  const amberTint = '#f59e0b';
  return (
    <View className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm">
      <TouchableOpacity
        onPress={onPress}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel={t('medications.card.viewAllA11y', {
          defaultValue: 'View all medications',
        })}
        className="flex-row items-center justify-between gap-2 mb-3"
      >
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <View
            className="h-8 w-8 rounded-xl items-center justify-center"
            style={{ backgroundColor: withAlpha(amberTint, 0.15) }}
          >
            <Icon name="medication" size={16} color={amberTint} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {eyebrow ??
                t('medications.card.scheduleEyebrow', {
                  defaultValue: 'Schedule',
                })}
            </Text>
            <Text
              className="text-base font-bold text-text-primary leading-tight"
              numberOfLines={1}
            >
              {t('medications.card.title', { defaultValue: 'Medications' })}
            </Text>
          </View>
        </View>
        <View className="rounded-full bg-raised border border-border-subtle px-2.5 py-1 flex-row items-center gap-0.5">
          <Text className="text-xs font-semibold text-accent-primary">
            {t('medications.card.viewAll', { defaultValue: 'View all' })}
          </Text>
          <Icon name="chevron-forward" size={13} color={accentPrimary} />
        </View>
      </TouchableOpacity>

      {children}
    </View>
  );
}

export default MedicationsCard;
