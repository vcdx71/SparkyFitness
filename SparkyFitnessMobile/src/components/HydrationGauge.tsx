import {
  Canvas,
  Group,
  LinearGradient,
  Path,
  Rect,
  RoundedRect,
  Skia,
  rect,
  rrect,
  vec,
} from '@shopify/react-native-skia';
import React, { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useCSSVariable } from 'uniwind';
import { formatLocalizedNumber } from '../localization';
import { withAlpha } from '../utils/colors';
import {
  WATER_UNIT_LABELS,
  formatVolumeForUnit,
  volumeFromMl,
} from '../utils/unitConversions';
import Icon from './Icon';

interface ContainerOption {
  id: number;
  name: string;
}

/** A one-tap drink. Carries its own amount so the card can state it. */
interface QuickAddPreset extends ContainerOption {
  pressLabel?: string;
}

interface HydrationGaugeProps {
  consumed: number; // ml
  goal: number; // ml
  // #1557, #1629: the portion of `consumed` folded in from logged food's
  // water content. 0/undefined when the user hasn't opted in, in which case
  // no caption renders -- a caption on every day would say nothing new.
  fromFoodMl?: number;
  unit?: string;
  containerVolume?: number | null; // ml per press; null when not measured in ml
  /**
   * What one press logs when the container is linked to a food, e.g.
   * "250 ml of Ice Coffe". A linked container has no volume of its own, so
   * there is no millilitre figure to state.
   */
  linkedPressLabel?: string;
  /** Opens the container screen when there is no container to press. */
  onConfigure?: () => void;
  /** Opens the day's drinks; adds a History link to the header when set. */
  onPressHistory?: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  /** Opens the custom-amount sheet; the per-press pill becomes its trigger. */
  onCustomAmount?: () => void;
  disableDecrement?: boolean;
  containers?: ContainerOption[];
  // A preset is one drink logged once, not a vessel to select: these render as
  // their own tap-to-log row rather than joining the container chips, which is
  // why tapping "Latte" used to select it and log nothing.
  quickAddPresets?: QuickAddPreset[];
  onQuickAdd?: (id: number) => void;
  activeContainerId?: number;
  onSelectContainer?: (id: number) => void;
}

const CAPSULE_WIDTH = 46;
const CAPSULE_HEIGHT = 96;
const CAPSULE_INSET = 2;
const CAPSULE_INNER_W = CAPSULE_WIDTH - CAPSULE_INSET * 2;
const CAPSULE_INNER_H = CAPSULE_HEIGHT - CAPSULE_INSET * 2;
const CAPSULE_RADIUS = CAPSULE_INNER_W / 2;

const HydrationGauge: React.FC<HydrationGaugeProps> = ({
  consumed,
  goal,
  fromFoodMl,
  unit = 'ml',
  containerVolume,
  linkedPressLabel,
  onConfigure,
  onPressHistory,
  onIncrement,
  onDecrement,
  disableDecrement,
  containers,
  activeContainerId,
  onSelectContainer,
  quickAddPresets,
  onQuickAdd,
  onCustomAmount,
}) => {
  const { t } = useTranslation();
  const [hydrationColor, trackColor, accentPrimary, onAccent, textPrimary] =
    useCSSVariable([
      '--color-hydration',
      '--color-progress-track',
      '--color-accent-primary',
      '--color-on-accent',
      '--color-text-primary',
    ]) as [string, string, string, string, string];

  const progress = goal > 0 ? Math.min(consumed / goal, 1) : 0;
  const pct = goal > 0 ? Math.min(100, Math.round((consumed / goal) * 100)) : 0;

  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withTiming(progress, {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, animatedProgress]);

  const capsuleClip = useMemo(
    () =>
      rrect(
        rect(CAPSULE_INSET, CAPSULE_INSET, CAPSULE_INNER_W, CAPSULE_INNER_H),
        CAPSULE_RADIUS,
        CAPSULE_RADIUS
      ),
    []
  );

  const fillPath = useDerivedValue(() => {
    const fillH = CAPSULE_INNER_H * animatedProgress.value;
    const y = CAPSULE_INSET + CAPSULE_INNER_H - fillH;
    return Skia.Path.Rect(
      Skia.XYWHRect(CAPSULE_INSET, y, CAPSULE_INNER_W, fillH + 2)
    );
  });

  const displayConsumed = formatVolumeForUnit(
    volumeFromMl(consumed, unit),
    unit
  );
  const displayGoal = formatVolumeForUnit(volumeFromMl(goal, unit), unit);
  const unitLabel = WATER_UNIT_LABELS[unit] ?? unit;

  const showButtons = !!onIncrement || !!onDecrement;
  // "Nothing to press", not "no millilitres". A container linked to a food has
  // no volume of its own on purpose -- its credit is the food's water times the
  // hydration factor, which only the server can compute -- so keying the
  // buttons off containerVolume disabled a container the user had selected and
  // could see named right below them.
  const noContainer = containerVolume == null && !linkedPressLabel;
  // Shown whenever there is a vessel to name, not only when there are two to
  // choose between: with presets moved to their own row a user can be left
  // with just "Default", and hiding it then left the card silent about what
  // the +/- buttons were pressing.
  const showChips = (containers?.length ?? 0) > 0;

  const pressLabel =
    containerVolume != null
      ? t('dashboard.perPress', {
          defaultValue: '{{value}} {{unit}}',
          value: formatLocalizedNumber(volumeFromMl(containerVolume, unit), {
            maximumFractionDigits: 1,
          }),
          unit: unitLabel,
        })
      : (linkedPressLabel ?? null);

  const skyTint = hydrationColor || '#38bdf8';

  return (
    <View className="bg-surface border border-border-subtle rounded-2xl p-4 mb-3 shadow-sm">
      <View className="flex-row items-center justify-between gap-2 mb-3.5">
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <View
            className="h-8 w-8 rounded-xl items-center justify-center"
            style={{ backgroundColor: withAlpha(skyTint, 0.16) }}
          >
            <Icon name="water" size={16} color={skyTint} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              {t('dashboard.hydrationEyebrow', { defaultValue: 'Hydration' })}
            </Text>
            <Text
              className="text-base font-bold text-text-primary leading-tight"
              numberOfLines={1}
            >
              {t('dashboard.waterIntakeTitle', {
                defaultValue: 'Water Intake',
              })}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-2">
          {goal > 0 ? (
            <Text className="text-xs font-semibold tabular-nums text-text-muted">
              {formatLocalizedNumber(pct)}%
            </Text>
          ) : null}
          {onPressHistory ? (
            <Pressable
              onPress={onPressHistory}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="rounded-full bg-raised border border-border-subtle px-2.5 py-1 flex-row items-center gap-0.5"
              accessibilityRole="button"
              accessibilityLabel={t('waterLog.open', {
                defaultValue: 'Drink history',
              })}
            >
              <Text className="text-xs font-semibold text-accent-primary">
                {t('waterLog.history', { defaultValue: 'History' })}
              </Text>
              <Icon name="chevron-forward" size={13} color={accentPrimary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View className="flex-row items-center gap-4">
        {/* Sleek pill capsule tank matching Web Overview */}
        <Pressable
          onPress={onPressHistory ?? onCustomAmount}
          disabled={!onPressHistory && !onCustomAmount}
          style={({ pressed }) => (pressed ? { opacity: 0.8 } : null)}
        >
          <Canvas style={{ width: CAPSULE_WIDTH, height: CAPSULE_HEIGHT }}>
            <Group clip={capsuleClip}>
              <Rect
                x={0}
                y={0}
                width={CAPSULE_WIDTH}
                height={CAPSULE_HEIGHT}
                color={trackColor || '#1e293b'}
              />
              <Path path={fillPath}>
                <LinearGradient
                  start={vec(0, CAPSULE_HEIGHT)}
                  end={vec(0, 0)}
                  colors={[skyTint, withAlpha(skyTint, 0.58)]}
                />
              </Path>
            </Group>
            <RoundedRect
              x={CAPSULE_INSET}
              y={CAPSULE_INSET}
              width={CAPSULE_INNER_W}
              height={CAPSULE_INNER_H}
              r={CAPSULE_RADIUS}
              style="stroke"
              strokeWidth={2}
              color={withAlpha(skyTint, 0.85)}
            />
          </Canvas>
        </Pressable>

        <View className="flex-1 min-w-0">
          <View className="flex-row flex-wrap items-baseline gap-x-1.5">
            <Text className="text-2xl font-bold tabular-nums text-text-primary">
              {displayConsumed} {unitLabel}
            </Text>
            <Text className="text-sm text-text-secondary tabular-nums">
              {t('dashboard.ofVolume', {
                defaultValue: 'of {{value}} {{unit}}',
                value: displayGoal,
                unit: unitLabel,
              })}
            </Text>
          </View>
          {!!fromFoodMl && fromFoodMl > 0 && (
            <Text className="text-xs text-text-muted mt-0.5">
              {t('dashboard.waterFromFood', {
                defaultValue: 'Includes {{value}} {{unit}} from food',
                value: formatVolumeForUnit(
                  volumeFromMl(fromFoodMl, unit),
                  unit
                ),
                unit: unitLabel,
              })}
            </Text>
          )}

          {showButtons ? (
            <View className="flex-row flex-wrap items-center gap-2 mt-2.5">
              <Pressable
                onPress={onDecrement}
                disabled={disableDecrement || noContainer}
                accessibilityRole="button"
                accessibilityLabel={t('dashboard.removeWater', {
                  defaultValue: 'Remove water',
                })}
                hitSlop={4}
                className="h-8 min-w-9 rounded-full border border-border-subtle bg-raised px-3 items-center justify-center"
                style={({ pressed }) => ({
                  opacity:
                    disableDecrement || noContainer ? 0.35 : pressed ? 0.7 : 1,
                })}
              >
                <Icon
                  name="remove"
                  size={15}
                  color={textPrimary || '#f8fafc'}
                />
              </Pressable>

              <Pressable
                onPress={onIncrement}
                disabled={noContainer}
                accessibilityRole="button"
                accessibilityLabel={t('dashboard.addWater', {
                  defaultValue: 'Add water',
                })}
                hitSlop={4}
                className="h-8 rounded-full bg-accent-primary px-4 flex-row items-center justify-center gap-1"
                style={({ pressed }) => ({
                  opacity: noContainer ? 0.35 : pressed ? 0.8 : 1,
                })}
              >
                <Icon name="add" size={16} color={onAccent || '#ffffff'} />
              </Pressable>

              {pressLabel ? (
                <Pressable
                  onPress={onCustomAmount}
                  disabled={!onCustomAmount}
                  accessibilityRole="button"
                  accessibilityLabel={t('dashboard.customAmount', {
                    defaultValue: 'Custom amount',
                  })}
                  hitSlop={4}
                  className="h-8 rounded-full border border-border-subtle bg-raised px-3 items-center justify-center"
                  style={({ pressed }) => (pressed ? { opacity: 0.7 } : null)}
                >
                  <Text
                    className="text-xs font-semibold tabular-nums text-text-primary"
                    numberOfLines={1}
                  >
                    {pressLabel}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {showChips && (
            <View className="flex-row flex-wrap mt-2 gap-1.5">
              {containers!.map((c) => {
                const active = c.id === activeContainerId;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => onSelectContainer?.(c.id)}
                    accessibilityRole="button"
                    accessibilityLabel={t('dashboard.selectContainer', {
                      defaultValue: 'Select {{container}}',
                      container: c.name,
                    })}
                    accessibilityState={{ selected: active }}
                    className={`rounded-full px-2.5 py-0.5 border ${
                      active
                        ? 'bg-accent-primary/15 border-accent-primary/40'
                        : 'bg-raised border-border-subtle'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-semibold ${
                        active ? 'text-accent-primary' : 'text-text-secondary'
                      }`}
                    >
                      {c.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </View>

      {/* Uniform 2-column quick-add drinks grid matching Web Overview */}
      {quickAddPresets && quickAddPresets.length > 0 ? (
        <View className="mt-4 pt-3 border-t border-border-subtle">
          <Text className="text-[10px] font-bold uppercase tracking-wider text-text-muted mb-2">
            {t('dashboard.quickAddDrinks', { defaultValue: 'Quick add' })}
          </Text>
          <View className="flex-row flex-wrap justify-between gap-y-2">
            {quickAddPresets.map((preset) => (
              <Pressable
                key={preset.id}
                onPress={() => onQuickAdd?.(preset.id)}
                disabled={!onQuickAdd}
                accessibilityRole="button"
                accessibilityLabel={t('dashboard.logDrink', {
                  defaultValue: 'Log {{drink}}',
                  drink: preset.name,
                })}
                style={({ pressed }) => (pressed ? { opacity: 0.65 } : null)}
                className="w-[48.5%] flex-row items-center justify-between gap-1.5 rounded-xl border border-border-subtle bg-raised px-2.5 py-2"
              >
                <View className="min-w-0 flex-1">
                  <Text
                    className="text-xs font-semibold text-text-primary"
                    numberOfLines={2}
                  >
                    {preset.name}
                  </Text>
                  {preset.pressLabel ? (
                    <Text
                      className="text-[11px] text-text-muted tabular-nums"
                      numberOfLines={2}
                    >
                      {preset.pressLabel}
                    </Text>
                  ) : null}
                </View>
                <View
                  className="h-5 w-5 rounded-full items-center justify-center"
                  style={{
                    backgroundColor: withAlpha(
                      accentPrimary || '#3b82f6',
                      0.16
                    ),
                  }}
                >
                  <Icon
                    name="add"
                    size={13}
                    color={accentPrimary || '#3b82f6'}
                  />
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {/* No container to press. This used to be a dead sentence telling the
          user to go to the server; the containers screen lives here now, so
          it is a way in. */}
      {showButtons && containerVolume == null && !linkedPressLabel ? (
        <Pressable
          accessibilityRole="button"
          onPress={onConfigure}
          disabled={!onConfigure}
          style={({ pressed }) => (pressed ? { opacity: 0.6 } : null)}
        >
          <Text
            className={`text-xs text-center mt-2.5 ${
              onConfigure ? 'text-accent-primary' : 'text-text-muted'
            }`}
          >
            {t('dashboard.chooseWaterContainer', {
              defaultValue:
                'Choose a water container to enable quick add/remove',
            })}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};

export default HydrationGauge;
