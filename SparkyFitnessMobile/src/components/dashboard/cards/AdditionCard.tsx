import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useCSSVariable } from 'uniwind';
import Icon, { type IconName } from '../../Icon';
import { formatLocalizedNumber } from '../../../localization';
import { withAlpha } from '../../../utils/colors';
import type { DashboardSize } from './defineDashboardCard';

export type ViewStatus = {
  isConnected: boolean;
  onPress?: () => void;
  loading?: boolean;
  error?: boolean;
};

export const number = (value: number, digits = 0) =>
  formatLocalizedNumber(value, { maximumFractionDigits: digits });

export function AdditionCard({
  title,
  eyebrow,
  icon,
  showTitle,
  tone,
  size,
  onPress,
  children,
}: {
  title: string;
  eyebrow?: string;
  icon?: IconName;
  showTitle: boolean;
  tone: string;
  size: DashboardSize;
  onPress?: () => void;
  children: ReactNode;
}) {
  const accent = useCSSVariable('--color-accent-primary') as string;
  const toneColor = useCSSVariable(`--color-${tone}`) as string;
  const tint = toneColor || accent || '#3b82f6';
  const { fontScale } = useWindowDimensions();
  const compact = size.rowSpan === 1;
  const [height, setHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const scale =
    height > 0 && contentHeight > height ? height / contentHeight : 1;
  return (
    <View
      className="flex-1 rounded-2xl bg-surface border border-border-subtle shadow-sm overflow-hidden"
      testID={`dashboard-addition-${tone}`}
      onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
    >
      {/* Measure natural content height independently of the fixed grid cell.
          The transform changes the display size without changing that layout. */}
      <View
        testID="dashboard-addition-content"
        accessibilityLabel={showTitle ? undefined : title}
        className="absolute inset-x-0 top-0"
        onLayout={({ nativeEvent }) =>
          setContentHeight(nativeEvent.layout.height)
        }
        style={{
          minHeight: height,
          transformOrigin: 'top center',
          transform: [{ scale }],
          gap: compact ? 4 : 7,
          paddingHorizontal: compact ? 10 : 12,
          paddingVertical: compact ? 7 : 10,
          paddingRight: !showTitle && onPress ? 32 : compact ? 10 : 12,
        }}
      >
        {showTitle ? (
          <Pressable
            disabled={!onPress}
            onPress={onPress}
            accessibilityRole={onPress ? 'button' : 'header'}
            accessibilityLabel={title}
            className="flex-row items-center gap-2"
          >
            {icon ? (
              <View
                className={
                  compact
                    ? 'h-6 w-6 rounded-lg items-center justify-center'
                    : 'h-7 w-7 rounded-xl items-center justify-center'
                }
                style={{ backgroundColor: withAlpha(tint, 0.15) }}
              >
                <Icon name={icon} size={compact ? 12 : 14} color={tint} />
              </View>
            ) : (
              <View
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: tint }}
              />
            )}
            <View className="flex-1 min-w-0">
              {!compact && eyebrow ? (
                <Text
                  className="text-[10px] font-bold uppercase tracking-wider text-text-muted"
                  numberOfLines={1}
                >
                  {eyebrow}
                </Text>
              ) : null}
              <Text
                className="text-text-primary font-bold leading-tight"
                style={{ fontSize: compact ? 12 : 14 }}
                numberOfLines={1}
              >
                {title}
              </Text>
            </View>
            {onPress && (
              <View className="h-6 w-6 rounded-full bg-raised border border-border-subtle items-center justify-center">
                <Icon name="chevron-forward" size={12} color={accent} />
              </View>
            )}
          </Pressable>
        ) : null}
        {onPress ? (
          <Pressable
            accessible={false}
            onPress={onPress}
            style={{ flexGrow: 1, gap: compact ? 3 : 6 }}
          >
            {children}
          </Pressable>
        ) : (
          <View
            style={{
              flexGrow: 1,
              gap: compact ? 3 : 6,
              justifyContent:
                compact && fontScale <= 1.15 ? 'center' : undefined,
            }}
          >
            {children}
          </View>
        )}
      </View>
      {!showTitle && onPress && (
        <Pressable
          className="absolute right-2 top-2 h-6 w-6 rounded-full bg-raised border border-border-subtle items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel={title}
          onPress={onPress}
        >
          <Icon name="chevron-forward" size={12} color={accent} />
        </Pressable>
      )}
    </View>
  );
}

export function Caption({ children }: { children: ReactNode }) {
  return <Text className="text-xs text-text-secondary">{children}</Text>;
}

export function Headline({
  children,
  color,
  compact,
  suffix,
}: {
  children: ReactNode;
  color?: string;
  compact?: boolean;
  suffix?: string;
}) {
  const textColor = useCSSVariable('--color-text-primary') as string;
  const value = (
    <Text
      className="font-bold"
      style={{
        color: color ?? textColor,
        fontSize: compact ? 19 : 26,
        fontVariant: ['tabular-nums'],
      }}
    >
      {children}
    </Text>
  );
  if (!suffix) return value;

  // Keep the suffix's line height from affecting the larger text on Android.
  return (
    <View accessible className="flex-row flex-wrap items-baseline gap-x-1">
      {value}
      <Text className="text-xs font-bold text-text-secondary">{suffix}</Text>
    </View>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return (
    <View className="rounded-xl bg-raised border border-border-subtle px-2.5 py-2 gap-1">
      {children}
    </View>
  );
}

export function CardAction({
  label,
  onPress,
}: {
  label: string;
  onPress?: () => void;
}) {
  if (!onPress)
    return (
      <View className="self-start rounded-full bg-raised border border-border-subtle px-3 py-1">
        <Text className="text-accent-primary text-xs font-semibold">
          {label}
        </Text>
      </View>
    );
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="self-start rounded-full bg-raised border border-border-subtle px-3 py-1.5"
      style={({ pressed }) => (pressed ? { opacity: 0.75 } : null)}
    >
      <Text className="text-accent-primary text-xs font-semibold">{label}</Text>
    </Pressable>
  );
}

export function CardStatus({
  label,
  loading,
  error,
  connected = true,
  children,
}: {
  label: string;
  loading?: boolean;
  error?: boolean;
  connected?: boolean;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <View className="flex-1 justify-center items-center gap-1">
      <Text className="text-center text-text-primary text-sm font-semibold">
        {loading
          ? t('dashboardAdditions.loading', { defaultValue: 'Loading…' })
          : !connected && error
            ? t('dashboardAdditions.offline', {
                defaultValue: 'Data unavailable offline',
              })
            : error
              ? t('dashboardAdditions.unavailable', {
                  defaultValue: 'Data unavailable',
                })
              : label}
      </Text>
      {!loading && children}
    </View>
  );
}

export function Track({
  fraction,
  color,
}: {
  fraction: number;
  color: string;
}) {
  return (
    <View
      className="h-2 rounded-full bg-progress-track overflow-hidden"
      importantForAccessibility="no"
    >
      <View
        className="h-full rounded-full"
        style={{
          backgroundColor: color,
          width: `${100 * Math.max(0, Math.min(1, fraction))}%`,
        }}
      />
    </View>
  );
}

export function Trend({
  series,
  height = 37,
  label,
}: {
  series: { values: (number | null)[]; color: string }[];
  height?: number;
  label: string;
}) {
  const points = series.flatMap(({ values }) =>
    values.filter(
      (value): value is number => value != null && Number.isFinite(value)
    )
  );
  if (!points.length) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={{ height }}
    >
      <Svg
        width="100%"
        height={height}
        viewBox={`0 0 200 ${height}`}
        preserveAspectRatio="none"
      >
        {series.map(({ values, color }) => {
          let path = '';
          const marks = values.map((value, i) => {
            if (value == null) return null;
            const x = 3 + (194 * i) / Math.max(1, values.length - 1);
            const y =
              min === max
                ? height / 2
                : 3 + ((height - 6) * (max - value)) / (max - min);
            path += `${i === 0 || values[i - 1] == null ? 'M' : 'L'}${x} ${y} `;
            return values[i - 1] == null && values[i + 1] == null ? (
              <Circle key={i} cx={x} cy={y} r={2} fill={color} />
            ) : null;
          });
          return (
            <G key={color}>
              <Path d={path} stroke={color} strokeWidth={2} fill="none" />
              {marks}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

export function useCardLayout(size: DashboardSize) {
  const { fontScale } = useWindowDimensions();
  return {
    wide: size.columnSpan >= 3 && fontScale <= 1.65,
    tall: size.rowSpan >= 3,
    expanded: size.columnSpan === 4 && size.rowSpan >= 3,
  };
}
