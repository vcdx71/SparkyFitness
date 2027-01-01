import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, Pressable } from 'react-native';
import { useCSSVariable } from 'uniwind';
import type { Meal } from '../types/meals';
import { mealToFoodInfo } from '../types/foodInfo';
import { useProfile } from '../hooks';
import { deriveShareStatus } from '../utils/shareStatus';
import ShareStatusBadge from './ShareStatusBadge';
import Icon from './Icon';
import FoodThumbnail from './FoodThumbnail';
import { useFoodImageSourceContext } from './FoodImageSourceProvider';
import { primaryImageOf, usableFoodImages } from '../utils/foodImages';
import { useOpenLightbox } from './LightboxProvider';
import { energyUnitLabel, roundedEnergy } from '../utils/energyUnit';
import { useEnergyUnit } from '../hooks/useEnergyUnit';
import { formatLocalizedNumber } from '../localization';

interface MealLibraryRowProps {
  meal: Meal;
  onPress?: () => void;
  showDivider?: boolean;
  /** Render inside a bordered editorial card (used by FoodSearchScreen). */
  card?: boolean;
  // Renders an outline "Meal" badge next to the name. Used where meals are
  // merged into a list alongside foods (the food-search landing), so a meal is
  // not mistaken for a food. Off by default for lists that already have a
  // meals-only header. Mirrors the web food-search meal badge.
  showBadge?: boolean;
  // Marks the row with an accent star. Opt-in so the star stays confined to
  // food search, where favorites are a meaningful distinction — the other
  // screens using this row (meal library, meal picker) have no favorites
  // concept and should not sprout a star.
  isFavorite?: boolean;
}

const MealLibraryRow: React.FC<MealLibraryRowProps> = ({
  meal,
  onPress,
  showDivider = false,
  card = false,
  showBadge = false,
  isFavorite = false,
}) => {
  const { t } = useTranslation();
  const energyUnit = useEnergyUnit();
  const { profile } = useProfile();
  const status = deriveShareStatus(meal.user_id, meal.is_public, profile?.id);
  const foodInfo = useMemo(() => mealToFoodInfo(meal), [meal]);
  const itemCount = meal.foods.length;
  // Gold, not accent: this passive marker carries the "favorite" cue by colour,
  // leaving accent (blue) for tappable things. --color-cat-amber is the closest
  // token to web's yellow-500 and has a dark-mode value, unlike a raw hex.
  const [goldColor, proteinColor, carbsColor, fatColor] = useCSSVariable([
    '--color-cat-amber',
    '--color-macro-protein',
    '--color-macro-carbs',
    '--color-macro-fat',
  ]) as [string, string, string, string];
  const getImageSource = useFoodImageSourceContext();
  const images = usableFoodImages(meal.images);
  const showMacroSummary =
    card && (foodInfo.protein > 0 || foodInfo.carbs > 0 || foodInfo.fat > 0);

  const openLightbox = useOpenLightbox();
  const openImages =
    images.length > 0 ? () => openLightbox(images, 0, meal.name) : undefined;

  // Sibling, not nested — see FoodLibraryRow for why.
  return (
    <View
      className={
        card
          ? 'mx-4 mb-2 flex-row items-center rounded-2xl bg-surface border border-border-subtle overflow-hidden'
          : `flex-row items-center ${showDivider ? 'border-b border-border-subtle' : ''}`
      }
    >
      <View className={card ? 'pl-3 py-3' : 'pl-4 py-3'}>
        <FoodThumbnail
          image={primaryImageOf(meal)}
          getImageSource={getImageSource}
          size={card ? 44 : 40}
          onPress={openImages}
          variant="meal"
        />
      </View>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        className={card ? 'flex-1 pl-3 pr-3.5 py-3' : 'flex-1 pr-4 py-3'}
        style={({ pressed }) => (pressed && onPress ? { opacity: 0.7 } : null)}
      >
        <View className="flex-row justify-between items-center">
          <View className="flex-1 mr-3">
            <View className="flex-row items-center gap-1.5">
              <Text
                className={
                  card
                    ? 'text-text-primary text-[15px] font-semibold flex-shrink'
                    : 'text-text-primary text-base font-medium flex-shrink'
                }
                numberOfLines={1}
              >
                {meal.name}
              </Text>
              {showBadge ? (
                <View className="px-1.5 py-0.5 rounded-full bg-raised border border-border-subtle flex-shrink-0">
                  <Text className="text-text-muted text-[11px] font-semibold">
                    {t('foodSearch.labels.meal', { defaultValue: 'Meal' })}
                  </Text>
                </View>
              ) : null}
              {/* Icons center on the text's full line box (descender included),
                which reads ~1pt low against the visible letters; lift them. */}
              <ShareStatusBadge status={status} style={{ marginTop: -1 }} />
              {isFavorite && (
                <Icon
                  name="star"
                  size={15}
                  color={goldColor}
                  style={{ marginTop: -1 }}
                  accessibilityLabel={t('foodSearch.accessibility.favorite', {
                    defaultValue: 'Favorite',
                  })}
                />
              )}
            </View>
            {meal.description ? (
              <Text
                className="text-text-secondary text-xs mt-0.5"
                numberOfLines={1}
              >
                {meal.description}
              </Text>
            ) : null}
            {showMacroSummary ? (
              <View className="flex-row flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1">
                <View className="flex-row items-center gap-1">
                  <View
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: proteinColor }}
                  />
                  <Text className="text-text-muted text-[11px] font-medium">
                    {t('foodSearch.macros.proteinShort', {
                      defaultValue: 'P {{value}}g',
                      value: formatLocalizedNumber(foodInfo.protein, {
                        maximumFractionDigits: 1,
                      }),
                    })}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <View
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: carbsColor }}
                  />
                  <Text className="text-text-muted text-[11px] font-medium">
                    {t('foodSearch.macros.carbsShort', {
                      defaultValue: 'C {{value}}g',
                      value: formatLocalizedNumber(foodInfo.carbs, {
                        maximumFractionDigits: 1,
                      }),
                    })}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <View
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: fatColor }}
                  />
                  <Text className="text-text-muted text-[11px] font-medium">
                    {t('foodSearch.macros.fatShort', {
                      defaultValue: 'F {{value}}g',
                      value: formatLocalizedNumber(foodInfo.fat, {
                        maximumFractionDigits: 1,
                      }),
                    })}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
          <View className="items-end">
            <Text
              className={
                card
                  ? 'text-text-primary text-[15px] font-bold'
                  : 'text-text-primary text-base font-semibold'
              }
            >
              {roundedEnergy(foodInfo.calories, energyUnit)}{' '}
              {energyUnitLabel(energyUnit, t)}
            </Text>
            <Text className="text-text-muted text-xs mt-0.5">
              {t('foodSearch.labels.itemCount', {
                defaultValue: '{{count}} items',
                defaultValue_one: '{{count}} item',
                defaultValue_other: '{{count}} items',
                count: itemCount,
              })}
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
};

export default MealLibraryRow;
