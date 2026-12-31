import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { withAlpha } from '../utils/colors';
import Icon, { type IconName } from './Icon';

interface CreateTileProps {
  icon: IconName;
  title: string;
  subtitle: string;
  onPress: () => void;
  disabled?: boolean;
  className?: string;
}

const CreateTile: React.FC<CreateTileProps> = ({
  icon,
  title,
  subtitle,
  onPress,
  disabled = false,
  className = '',
}) => {
  const accentPrimary = useCSSVariable('--color-accent-primary') as string;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={disabled ? { opacity: 0.7 } : undefined}
      className={`bg-surface border border-border-subtle rounded-2xl px-3.5 py-3.5 flex-row items-center shadow-sm ${className}`}
    >
      <View
        className="w-10 h-10 rounded-xl items-center justify-center shrink-0"
        style={{ backgroundColor: withAlpha(accentPrimary, 0.12) }}
      >
        <Icon name={icon} size={20} color={accentPrimary} />
      </View>
      <View className="flex-1 ml-3">
        <Text className="text-text-primary text-sm font-semibold">{title}</Text>
        <Text className="text-text-secondary text-xs mt-0.5">{subtitle}</Text>
      </View>
    </TouchableOpacity>
  );
};

export default CreateTile;
