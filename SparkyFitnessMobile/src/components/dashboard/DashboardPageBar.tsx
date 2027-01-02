import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  type LayoutRectangle,
  type ScrollViewInstance,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useCSSVariable } from 'uniwind';
import Icon, { type IconName } from '../Icon';
import {
  type DashboardPage,
  type DashboardPageBarDisplay,
  type DashboardPageIcon,
} from '../../utils/dashboardLayout';
import { dashboardImageUri } from '../../services/dashboardImages';

const symbols: Record<
  Extract<DashboardPageIcon, { type: 'symbol' }>['name'],
  IconName
> = {
  home: 'tab-dashboard',
  fitness: 'page-fitness',
  moon: 'page-moon',
  nutrition: 'food',
  water: 'water',
  heart: 'heart-rate',
  pulse: 'page-activity',
  star: 'star',
  journal: 'document-text',
  person: 'page-person',
};

export function DashboardIcon({
  icon,
  color,
  size = 22,
}: {
  icon: DashboardPageIcon;
  color?: string;
  size?: number;
}) {
  const defaultColor = useCSSVariable('--color-text-primary') as string;
  const [failedImage, setFailedImage] = useState<string>();
  if (icon.type === 'emoji')
    return (
      <Text style={{ fontSize: size }} allowFontScaling={false}>
        {icon.value}
      </Text>
    );
  if (icon.type === 'image' && icon.id !== failedImage) {
    return (
      <Image
        source={{ uri: dashboardImageUri(icon.id) }}
        style={{ width: size, height: size, borderRadius: size / 4 }}
        onError={() => setFailedImage(icon.id)}
      />
    );
  }
  return (
    <Icon
      name={icon.type === 'symbol' ? symbols[icon.name] : 'page-home'}
      color={color ?? defaultColor}
      size={size}
    />
  );
}

export default function DashboardPageBar({
  pages,
  selectedId,
  display = 'icon',
  onSelect,
  onEdit,
}: {
  pages: DashboardPage[];
  selectedId: string;
  display?: DashboardPageBarDisplay;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
}) {
  const { t } = useTranslation();
  const home = t('dashboardPages.home', { defaultValue: 'Home' });
  const [selectedColor, secondaryColor] = useCSSVariable([
    '--color-accent-primary',
    '--color-text-secondary',
  ]) as [string, string];
  const scroll = useRef<ScrollViewInstance>(null);
  const measurements = useRef(new Map<string, LayoutRectangle>());
  const [width, setWidth] = useState(0);
  const innerWidth = Math.max(0, width - 8);
  const minItemWidth = display === 'both' ? 92 : display === 'text' ? 72 : 44;
  const equalWidth = innerWidth > 0 ? innerWidth / pages.length : minItemWidth;
  const itemMinWidth = Math.max(minItemWidth, equalWidth);
  const reveal = useCallback(() => {
    const item = measurements.current.get(selectedId);
    if (item && width)
      scroll.current?.scrollTo({
        x: Math.max(0, item.x + (item.width - width) / 2),
        animated: true,
      });
  }, [selectedId, width]);
  useEffect(() => {
    reveal();
  }, [reveal]);
  if (pages.length < 2) return null;
  const showIcon = display === 'icon' || display === 'both';
  const showText = display === 'text' || display === 'both';
  const iconSize = display === 'both' ? 15 : 17;
  return (
    <View
      testID="dashboard-page-bar"
      className="mx-4 mb-1.5 rounded-full bg-surface border border-border-subtle px-1.5 py-1 shadow-sm overflow-hidden"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          minWidth: innerWidth > 0 ? innerWidth : undefined,
          alignItems: 'center',
        }}
      >
        {pages.map((page) => {
          const selected = page.id === selectedId;
          const name = page.name || home;
          return (
            <Pressable
              key={page.id}
              accessibilityRole="tab"
              accessibilityLabel={name}
              accessibilityHint={t('dashboardPages.editHint', {
                defaultValue: 'Long press to edit this page',
              })}
              accessibilityState={{ selected }}
              hitSlop={{ top: 6, bottom: 6 }}
              className="items-center justify-center"
              style={
                display === 'icon'
                  ? { width: itemMinWidth, minHeight: 32 }
                  : { minWidth: itemMinWidth, minHeight: 32 }
              }
              onLayout={(event) => {
                measurements.current.set(page.id, event.nativeEvent.layout);
                if (selected) reveal();
              }}
              onPress={() => onSelect(page.id)}
              onLongPress={() => onEdit(page.id)}
              accessibilityActions={[
                {
                  name: 'longpress',
                  label: t('dashboardPages.edit', {
                    defaultValue: 'Edit page',
                  }),
                },
              ]}
              onAccessibilityAction={(event) => {
                if (event.nativeEvent.actionName === 'longpress')
                  onEdit(page.id);
              }}
            >
              <View className="items-center justify-center px-2.5 pt-0.5">
                <View
                  className="flex-row items-center justify-center gap-1.5"
                  style={{ opacity: selected ? 1 : 0.45 }}
                >
                  {showIcon ? (
                    <DashboardIcon
                      icon={page.icon}
                      size={iconSize}
                      color={selected ? selectedColor : secondaryColor}
                    />
                  ) : null}
                  {showText ? (
                    <Text
                      numberOfLines={1}
                      className={`text-xs ${
                        selected ? 'font-bold' : 'font-medium'
                      }`}
                      style={{
                        color: selected ? selectedColor : secondaryColor,
                      }}
                    >
                      {name}
                    </Text>
                  ) : null}
                </View>
                <View
                  testID={
                    selected ? `page-bar-indicator-${page.id}` : undefined
                  }
                  style={{
                    marginTop: 4,
                    height: 2.5,
                    width: display === 'icon' ? 24 : 34,
                    borderRadius: 999,
                    backgroundColor: selected ? selectedColor : 'transparent',
                  }}
                />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
