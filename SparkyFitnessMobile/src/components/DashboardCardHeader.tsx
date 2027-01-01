import React from 'react';
import { Text, View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { withAlpha } from '../utils/colors';
import Icon, { type IconName } from './Icon';

interface DashboardCardHeaderProps {
  icon: IconName;
  tint: string;
  eyebrow: string;
  title: string;
  /** Optional inline badge rendered next to the title. */
  badge?: React.ReactNode;
  /** Renders a rounded-full accent pill with a trailing chevron. */
  actionLabel?: string;
  /** Custom trailing node (overrides `actionLabel` and `showChevron`). */
  right?: React.ReactNode;
  /** Renders a subtle circular chevron badge when no `actionLabel` or `right` is set. */
  showChevron?: boolean;
  /** Bottom spacing class; defaults to `mb-3`. */
  className?: string;
}

/**
 * Shared editorial card header for Dashboard cards: tinted 32x32 icon pill,
 * uppercase tracked eyebrow, bold primary title, and rounded-full action pill.
 */
const DashboardCardHeader: React.FC<DashboardCardHeaderProps> = ({
  icon,
  tint,
  eyebrow,
  title,
  badge,
  actionLabel,
  right,
  showChevron = false,
  className = 'mb-3',
}) => {
  const [accentPrimary] = useCSSVariable(['--color-accent-primary']) as [
    string,
  ];
  const resolvedTint = tint || accentPrimary || '#3b82f6';

  return (
    <View
      className={`flex-row items-center justify-between gap-2 ${className}`}
    >
      <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
        <View
          className="h-8 w-8 rounded-xl items-center justify-center"
          style={{ backgroundColor: withAlpha(resolvedTint, 0.15) }}
        >
          <Icon name={icon} size={16} color={resolvedTint} />
        </View>
        <View className="min-w-0 flex-1">
          <Text
            className="text-[11px] font-bold uppercase tracking-wider text-text-muted"
            numberOfLines={1}
          >
            {eyebrow}
          </Text>
          {badge ? (
            <View className="flex-row items-center gap-1.5">
              <Text
                className="text-base font-bold text-text-primary leading-snug shrink"
                numberOfLines={2}
              >
                {title}
              </Text>
              {badge}
            </View>
          ) : (
            <Text
              className="text-base font-bold text-text-primary leading-snug"
              numberOfLines={2}
            >
              {title}
            </Text>
          )}
        </View>
      </View>

      {right ? (
        right
      ) : actionLabel ? (
        <View className="rounded-full bg-raised border border-border-subtle px-2.5 py-1 flex-row items-center gap-0.5">
          <Text className="text-xs font-semibold text-accent-primary">
            {actionLabel}
          </Text>
          <Icon name="chevron-forward" size={13} color={accentPrimary} />
        </View>
      ) : showChevron ? (
        <View className="h-7 w-7 rounded-full bg-raised border border-border-subtle items-center justify-center">
          <Icon name="chevron-forward" size={13} color={accentPrimary} />
        </View>
      ) : null}
    </View>
  );
};

export default DashboardCardHeader;
