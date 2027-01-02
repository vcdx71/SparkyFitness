import React from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, TouchableOpacity } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { withAlpha } from '../../utils/colors';
import Icon from '../Icon';
import AllergenBadges from '../AllergenBadges';
import ShareStatusBadge from '../ShareStatusBadge';
import VerifiedBadge from '../VerifiedBadge';
import { deriveShareStatus } from '../../utils/shareStatus';
import { formatServingUnit } from '../../utils/foodDetails';
import { foodItemToFoodInfo } from '../../types/foodInfo';
import FoodThumbnail from '../FoodThumbnail';
import { useFoodResultLayout } from './useFoodResultLayout';
import { useFoodImageSourceContext } from '../FoodImageSourceProvider';
import { primaryImageOf, usableFoodImages } from '../../utils/foodImages';
import { useOpenLightbox } from '../LightboxProvider';
import type { FoodInfoItem } from '../../types/foodInfo';
import type { FoodItem, TopFoodItem } from '../../types/foods';
import { energyUnitLabel, roundedEnergy } from '../../utils/energyUnit';
import { useEnergyUnit } from '../../hooks/useEnergyUnit';
import { useFoodRowUnits } from '../../hooks/useFoodRowUnits';
import FoodUnitsLine from '../FoodUnitsLine';
import FoodSourceCredit from '../FoodSourceCredit';
import { formatLocalizedNumber } from '../../localization';

/**
 * Multi-select affordance for the food-search landing lists (#1980). When
 * present, the row toggles basket selection instead of navigating, and shows
 * a leading checkbox glyph. Colors come from the caller (which owns the
 * theme's CSS variables) because this row keeps to className styling.
 */
export interface FoodRowSelection {
  isSelected: boolean;
  onToggle: () => void;
  accentColor: string;
  inactiveColor: string;
}

interface FoodResultRowProps {
  item: FoodItem | TopFoodItem;
  profileId?: string;
  isFavorite: boolean;
  favoriteGold: string;
  onSelect: (item: FoodInfoItem) => void;
  selection?: FoodRowSelection;
}

const FoodResultRow: React.FC<FoodResultRowProps> = ({
  item,
  profileId,
  isFavorite,
  favoriteGold,
  onSelect,
  selection,
}) => {
  const { t } = useTranslation();
  const energyUnit = useEnergyUnit();
  const { stacked, onLayout } = useFoodResultLayout();
  const [proteinColor, carbsColor, fatColor] = useCSSVariable([
    '--color-macro-protein',
    '--color-macro-carbs',
    '--color-macro-fat',
  ]) as [string, string, string];
  const status = deriveShareStatus(
    item.user_id,
    item.shared_with_public,
    profileId
  );
  const getImageSource = useFoodImageSourceContext();
  const openLightbox = useOpenLightbox();
  // The other units the food offers, loaded once the row has settled.
  const units = useFoodRowUnits({ foodId: item.id });
  const images = usableFoodImages(item.images);
  const protein = Number(item.default_variant.protein);
  const carbs = Number(item.default_variant.carbs);
  const fat = Number(item.default_variant.fat);
  const showMacroSummary =
    Number.isFinite(protein) &&
    Number.isFinite(carbs) &&
    Number.isFinite(fat) &&
    (protein > 0 || carbs > 0 || fat > 0);
  const isSelected = selection?.isSelected === true;
  // The thumbnail is a SIBLING of the row's pressable, never nested inside it —
  // nesting leaves the inner one live while the parent is disabled. Matches
  // FoodLibraryRow.
  return (
    <View
      className="mx-4 mb-2 rounded-2xl bg-surface border border-border-subtle overflow-hidden"
      style={
        isSelected && selection
          ? {
              borderColor: selection.accentColor,
              backgroundColor: withAlpha(selection.accentColor, 0.08),
            }
          : undefined
      }
      onLayout={onLayout}
    >
      <View className="flex-row items-center">
        <View className="pl-3 py-3">
          <FoodThumbnail
            image={primaryImageOf(item)}
            getImageSource={getImageSource}
            size={44}
            onPress={
              images.length > 0
                ? () => openLightbox(images, 0, item.name)
                : undefined
            }
          />
        </View>
        <TouchableOpacity
          className="flex-1 pr-3.5 py-3 gap-y-1.5"
          style={{ flexDirection: stacked ? 'column' : 'row' }}
          activeOpacity={0.7}
          accessibilityRole={selection ? 'checkbox' : undefined}
          accessibilityState={
            selection ? { checked: selection.isSelected } : undefined
          }
          accessibilityLabel={
            selection
              ? t('foodSearch.multiSelect.foodCheckbox', {
                  defaultValue: 'Select {{name}}',
                  name: item.name,
                })
              : undefined
          }
          onPress={() =>
            selection
              ? selection.onToggle()
              : onSelect(foodItemToFoodInfo(item))
          }
        >
          <View
            className={
              stacked ? 'flex-row items-start' : 'flex-1 flex-row items-center'
            }
          >
            {selection ? (
              <View className="ml-2.5">
                <Icon
                  name={
                    selection.isSelected
                      ? 'checkmark-circle-filled'
                      : 'checkmark-circle'
                  }
                  size={22}
                  color={
                    selection.isSelected
                      ? selection.accentColor
                      : selection.inactiveColor
                  }
                />
              </View>
            ) : null}
            <View className={stacked ? 'flex-1 ml-3' : 'flex-1 mx-3'}>
              <View className="flex-row flex-wrap items-start gap-1">
                <Text className="text-text-primary text-[15px] font-semibold shrink">
                  {item.name}
                </Text>
                {item.provider_verified ? (
                  <VerifiedBadge size="sm" style={{ marginTop: 2 }} />
                ) : null}
                <ShareStatusBadge status={status} style={{ marginTop: 3 }} />
                {isFavorite && (
                  <Icon
                    name="star"
                    size={15}
                    color={favoriteGold}
                    style={{ marginTop: 3 }}
                    accessibilityLabel={t('foodSearch.accessibility.favorite', {
                      defaultValue: 'Favorite',
                    })}
                  />
                )}
              </View>
              {item.brand ? (
                <Text className="text-text-secondary text-xs mt-0.5">
                  {item.brand}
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
                        value: formatLocalizedNumber(protein, {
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
                        value: formatLocalizedNumber(carbs, {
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
                        value: formatLocalizedNumber(fat, {
                          maximumFractionDigits: 1,
                        }),
                      })}
                    </Text>
                  </View>
                </View>
              ) : null}
              <AllergenBadges
                allergens={item.default_variant.allergens}
                traces={item.default_variant.traces}
              />
              {/* In this column, not the nutrient one: only here can a long
              units line wrap instead of running off the screen edge. */}
              <FoodUnitsLine
                units={units}
                defaultVariant={item.default_variant}
              />
            </View>
          </View>
          <View
            className={
              stacked
                ? 'ml-3 flex-row flex-wrap gap-x-3 items-baseline'
                : 'items-end justify-center'
            }
          >
            <Text className="text-text-primary text-[15px] font-bold">
              {roundedEnergy(item.default_variant.calories, energyUnit)}{' '}
              {energyUnitLabel(energyUnit, t)}
            </Text>
            <Text className="text-text-muted text-xs mt-0.5">
              {/* i18n-audit-ignore-next-line hardcoded-ui-text -- quantity and unit are literal data values. */}
              <>
                {item.default_variant.serving_size}{' '}
                {formatServingUnit(item.default_variant.serving_unit)}
              </>
            </Text>
          </View>
        </TouchableOpacity>
      </View>
      <FoodSourceCredit
        providerType={item.provider_type}
        className="pl-[68px] pr-3.5 pb-2.5"
      />
    </View>
  );
};

export default FoodResultRow;
