import AllergenBadges from '../AllergenBadges';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useCSSVariable } from 'uniwind';
import Button from '../ui/Button';
import Icon from '../Icon';
import MealLibraryRow from '../MealLibraryRow';
import VerifiedBadge from '../VerifiedBadge';
import FoodResultRow from './FoodResultRow';
import type { FoodRowSelection } from './FoodResultRow';
import FoodThumbnail from '../FoodThumbnail';
import { useFoodResultLayout } from './useFoodResultLayout';
import { useFoodImageSourceContext } from '../FoodImageSourceProvider';
import { externalFoodImage } from '../../utils/foodImages';
import { useOpenLightbox } from '../LightboxProvider';
import { landingKey } from '../../utils/landingLists';
import {
  formatServingDescription,
  formatServingUnit,
} from '../../utils/foodDetails';
import FoodUnitsLine from '../FoodUnitsLine';
import FoodSourceCredit from '../FoodSourceCredit';
import { mealToFoodInfo } from '../../types/foodInfo';
import type { FoodInfoItem } from '../../types/foodInfo';
import type { ExternalFoodItem } from '../../types/externalFoods';
import type { ExternalProvider } from '../../types/externalProviders';
import type { ResultRow } from './types';
import type { OwnershipFilter } from '../../utils/shareStatus';
import { energyUnitLabel, roundedEnergy } from '../../utils/energyUnit';
import { useEnergyUnit } from '../../hooks/useEnergyUnit';
import { usePreferences } from '../../hooks/usePreferences';
import { useFoodLoggingPreferences } from '../../hooks/useFoodLoggingPreferences';
import { toDisplayCarbs } from '@workspace/shared';
import { formatLocalizedNumber } from '../../localization';

interface OnlineResultRowProps {
  item: ExternalFoodItem;
  badge?: string;
  providerId?: string;
  accentColor: string;
  loadingFoodId: string | null;
  getProviderColor: (providerId?: string | null) => string;
  onSelect: (item: ExternalFoodItem, providerId?: string) => Promise<void>;
  showMacros?: boolean;
}

export const OnlineResultRow: React.FC<OnlineResultRowProps> = ({
  item,
  badge,
  providerId,
  accentColor,
  loadingFoodId,
  getProviderColor,
  onSelect,
  showMacros = false,
}) => {
  const { t } = useTranslation();
  const energyUnit = useEnergyUnit();
  const { stacked, onLayout } = useFoodResultLayout();
  const [proteinColor, carbsColor, fatColor] = useCSSVariable([
    '--color-macro-protein',
    '--color-macro-carbs',
    '--color-macro-fat',
  ]) as [string, string, string];
  const { preferences } = usePreferences();
  const { carbDisplayBasis } = useFoodLoggingPreferences();
  const useNetCarbs =
    preferences?.show_net_carbs === true ||
    carbDisplayBasis === 'excluding_fiber';
  const getImageSource = useFoodImageSourceContext();
  const openLightbox = useOpenLightbox();
  // A provider result shows only the units its search response already
  // carries: a details call per row would spend the server's single shared
  // product read on rows nobody opens.
  const image = externalFoodImage(item);
  const showCompactMacros =
    !showMacros &&
    item.recipe_has_nutrition !== false &&
    item.has_core_nutrition !== false &&
    (item.protein > 0 || item.carbs > 0 || item.fat > 0);
  // Sibling thumbnail, not nested in the row's pressable — see FoodResultRow.
  return (
    <View
      className="mx-4 mb-2 rounded-2xl bg-surface border border-border-subtle overflow-hidden"
      onLayout={onLayout}
    >
      <View className="flex-row items-center">
        <View className="pl-3 py-3">
          <FoodThumbnail
            image={image}
            getImageSource={getImageSource}
            size={44}
            onPress={
              image ? () => openLightbox([image], 0, item.name) : undefined
            }
          />
        </View>
        <TouchableOpacity
          className="flex-1 pr-3.5 py-3 gap-y-1.5"
          style={{ flexDirection: stacked ? 'column' : 'row' }}
          activeOpacity={0.7}
          disabled={loadingFoodId !== null}
          onPress={() => {
            void onSelect(item, providerId);
          }}
        >
          <View className={stacked ? 'ml-3' : 'flex-1 mx-3 justify-center'}>
            <View className="flex-row flex-wrap items-start gap-1">
              <Text className="text-text-primary text-[15px] font-semibold shrink">
                {item.name}
              </Text>
              {item.provider_verified ? (
                <VerifiedBadge size="sm" style={{ marginTop: 2 }} />
              ) : null}
            </View>
            {badge || item.brand ? (
              <View className="flex-row flex-wrap items-center gap-1.5 mt-0.5">
                {badge ? (
                  <View className="max-w-full px-2 py-0.5 rounded-full overflow-hidden">
                    <View
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: getProviderColor(providerId),
                        opacity: 0.12,
                      }}
                    />
                    <Text
                      className="text-[11px] font-semibold"
                      style={{ color: getProviderColor(providerId) }}
                    >
                      {badge}
                    </Text>
                  </View>
                ) : null}
                {item.brand ? (
                  <Text className="text-text-secondary text-xs">
                    {item.brand}
                  </Text>
                ) : null}
              </View>
            ) : null}
            {showCompactMacros ? (
              <View className="flex-row flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1">
                <View className="flex-row items-center gap-1">
                  <View
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: proteinColor }}
                  />
                  <Text className="text-text-muted text-[11px] font-medium">
                    {t('foodSearch.macros.proteinShort', {
                      defaultValue: 'P {{value}}g',
                      value: formatLocalizedNumber(item.protein, {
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
                      value: formatLocalizedNumber(item.carbs, {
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
                      value: formatLocalizedNumber(item.fat, {
                        maximumFractionDigits: 1,
                      }),
                    })}
                  </Text>
                </View>
              </View>
            ) : null}
            <AllergenBadges allergens={item.allergens} traces={item.traces} />
            {/* In this column, not the nutrient one: only here can a long
              units line wrap instead of running off the screen edge. */}
            <FoodUnitsLine
              units={item.variants}
              defaultVariant={{
                serving_size: item.serving_size,
                serving_unit: item.serving_unit,
                serving_description: item.serving_description,
              }}
            />
            {showMacros &&
              item.recipe_has_nutrition !== false &&
              (item.has_core_nutrition === false ? (
                item.has_calories === true ? (
                  <Text className="text-text-secondary text-xs">
                    {t('foodSearch.foodResultCard.tapForFullNutrition', {
                      defaultValue: 'Tap for full nutrition',
                    })}
                  </Text>
                ) : null
              ) : (
                <Text className="text-text-secondary text-xs">
                  {useNetCarbs
                    ? t('recipeImport.searchMacrosNetCarbs', {
                        defaultValue:
                          'Protein {{protein}} g · Net Carbs {{carbs}} g · Fat {{fat}} g',
                        protein: formatLocalizedNumber(item.protein, {
                          maximumFractionDigits: 2,
                        }),
                        carbs: formatLocalizedNumber(
                          toDisplayCarbs(
                            item.carbs,
                            (item as { dietary_fiber?: number | null })
                              .dietary_fiber ?? 0,
                            'excluding_fiber'
                          ),
                          {
                            maximumFractionDigits: 2,
                          }
                        ),
                        fat: formatLocalizedNumber(item.fat, {
                          maximumFractionDigits: 2,
                        }),
                      })
                    : t('recipeImport.searchMacros', {
                        defaultValue:
                          'Protein {{protein}} g · Carbs {{carbs}} g · Fat {{fat}} g',
                        protein: formatLocalizedNumber(item.protein, {
                          maximumFractionDigits: 2,
                        }),
                        carbs: formatLocalizedNumber(item.carbs, {
                          maximumFractionDigits: 2,
                        }),
                        fat: formatLocalizedNumber(item.fat, {
                          maximumFractionDigits: 2,
                        }),
                      })}
                </Text>
              ))}
          </View>
          <View
            className={
              stacked
                ? 'ml-3 flex-row flex-wrap gap-x-3 items-baseline'
                : 'items-end justify-center max-w-[48%]'
            }
          >
            {loadingFoodId === item.id ? (
              <ActivityIndicator size="small" color={accentColor} />
            ) : (
              <>
                <Text className="text-text-primary text-[15px] font-bold">
                  {item.recipe_has_nutrition === false
                    ? t('recipeImport.noDeclaredNutrition', {
                        defaultValue: 'No declared nutrition',
                      })
                    : item.has_core_nutrition === false &&
                        item.has_calories !== true
                      ? t('foodSearch.foodResultCard.tapForNutrition', {
                          defaultValue: 'Tap for nutrition',
                        })
                      : `${roundedEnergy(item.calories, energyUnit)} ${energyUnitLabel(energyUnit, t)}`}
                </Text>
                <Text className="text-text-muted text-xs mt-0.5">
                  {item.serving_description
                    ? formatServingDescription(item.serving_description)
                    : `${item.serving_size} ${formatServingUnit(item.serving_unit)}`}
                </Text>
              </>
            )}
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

interface ShowAllProviderRowProps {
  provider: ExternalProvider;
  count: number;
  accentColor: string;
  onSelectProvider: (providerId: string) => void;
}

// "Show all N <provider> results" → switch into single-provider mode for that
// provider, which shows the full paginated list.
const ShowAllProviderRow: React.FC<ShowAllProviderRowProps> = ({
  provider,
  count,
  accentColor,
  onSelectProvider,
}) => {
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      className="mx-4 mb-2 px-4 py-3 rounded-2xl bg-surface border border-border-subtle flex-row items-center justify-between"
      activeOpacity={0.7}
      onPress={() => onSelectProvider(provider.id)}
    >
      <Text className="text-sm font-semibold" style={{ color: accentColor }}>
        {t('foodSearch.actions.showAllProviderResults', {
          defaultValue: 'Show all {{count}} {{provider}} results',
          count,
          provider: provider.provider_name,
        })}
      </Text>
      <Icon name="chevron-forward" size={16} color={accentColor} />
    </TouchableOpacity>
  );
};

interface ShowAllLocalRowProps {
  section: 'foods' | 'meals';
  count: number;
  accentColor: string;
  onShowAll: (section: 'foods' | 'meals') => void;
}

const ShowAllLocalRow: React.FC<ShowAllLocalRowProps> = ({
  section,
  count,
  accentColor,
  onShowAll,
}) => {
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      className="mx-4 mb-2 px-4 py-3 rounded-2xl bg-surface border border-border-subtle flex-row items-center justify-between"
      activeOpacity={0.7}
      onPress={() => onShowAll(section)}
    >
      <Text className="text-sm font-semibold" style={{ color: accentColor }}>
        {t('foodSearch.actions.showAllLocalResults', {
          defaultValue: 'Show all {{count}} {{itemType}}',
          count,
          itemType:
            section === 'foods'
              ? t('foodSearch.labels.foods', { defaultValue: 'foods' })
              : t('foodSearch.labels.meals', { defaultValue: 'meals' }),
        })}
      </Text>
      <Icon name="chevron-forward" size={16} color={accentColor} />
    </TouchableOpacity>
  );
};

const ProviderSkeletonRow: React.FC<{ textMuted: string }> = ({
  textMuted,
}) => (
  <View className="mx-4 mb-2 p-4 rounded-2xl bg-surface border border-border-subtle gap-2.5">
    {[0.8, 0.6, 0.7].map((w, i) => (
      <View
        key={i}
        className="h-3.5 rounded-full"
        style={{
          width: `${w * 100}%`,
          backgroundColor: textMuted,
          opacity: 0.15,
        }}
      />
    ))}
  </View>
);

interface LocalStatusRowProps {
  pending: boolean;
  isMealBuilderMode: boolean;
  accentColor: string;
  ownershipFilter: OwnershipFilter;
  onResetOwnershipFilter: () => void;
}

const LocalStatusRow: React.FC<LocalStatusRowProps> = ({
  pending,
  isMealBuilderMode,
  accentColor,
  ownershipFilter,
  onResetOwnershipFilter,
}) => {
  const { t } = useTranslation();
  const filterLabels: Record<OwnershipFilter, string> = {
    all: t('foodSearch.filter.all', { defaultValue: 'All' }),
    mine: t('foodSearch.filter.mine', { defaultValue: 'Mine' }),
    family: t('foodSearch.filter.family', { defaultValue: 'Family' }),
    public: t('foodSearch.filter.public', { defaultValue: 'Public' }),
  };
  const isFiltered = ownershipFilter !== 'all';
  const baseMessage = isMealBuilderMode
    ? t('foodSearch.states.noSavedFoods', {
        defaultValue: 'No saved foods found',
      })
    : t('foodSearch.states.noSavedFoodsMeals', {
        defaultValue: 'No saved foods or meals found',
      });
  // A persisted non-default filter can empty the local sections; naming the
  // filter and offering the reset keeps that from reading as missing data.
  const message = isFiltered
    ? t('foodSearch.states.noFilteredSaved', {
        defaultValue: '{{message}} in {{filter}}',
        message: baseMessage,
        filter: filterLabels[ownershipFilter],
      })
    : baseMessage;
  return (
    <View className="mx-4 my-2 px-5 py-6 rounded-2xl bg-surface border border-border-subtle items-center justify-center">
      <View
        className="items-center"
        style={{ opacity: pending ? 0 : 1 }}
        pointerEvents={pending ? 'none' : 'auto'}
        importantForAccessibility={pending ? 'no-hide-descendants' : 'yes'}
        accessibilityElementsHidden={pending}
      >
        <Text className="text-text-secondary text-base text-center">
          {message}
        </Text>
        {isFiltered ? (
          <Button
            variant="secondary"
            onPress={onResetOwnershipFilter}
            className="mt-3 px-5"
          >
            {t('foodSearch.filter.showAll', { defaultValue: 'Show All' })}
          </Button>
        ) : null}
      </View>
      {pending ? (
        <View
          className="absolute inset-0 items-center justify-center"
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={
            isMealBuilderMode
              ? t('foodSearch.accessibility.searchingFoods', {
                  defaultValue: 'Searching saved foods',
                })
              : t('foodSearch.accessibility.searchingFoodsMeals', {
                  defaultValue: 'Searching saved foods and meals',
                })
          }
        >
          <ActivityIndicator size="small" color={accentColor} />
        </View>
      ) : null}
    </View>
  );
};

interface FoodSearchResultRowProps {
  row: ResultRow;
  profileId?: string;
  favoriteKeys: Set<string>;
  favoriteGold: string;
  accentColor: string;
  textMuted: string;
  loadingFoodId: string | null;
  isMealBuilderMode: boolean;
  ownershipFilter: OwnershipFilter;
  onResetOwnershipFilter: () => void;
  getProviderColor: (providerId?: string | null) => string;
  onSelectFood: (item: FoodInfoItem) => void;
  /** Multi-select affordance for LOCAL food rows only (#1980 request 2);
   * meals and online provider results never receive it. */
  selection?: FoodRowSelection;
  onSelectOnlineFood: (
    item: ExternalFoodItem,
    providerId?: string
  ) => Promise<void>;
  onSelectProvider: (providerId: string) => void;
  onShowAllLocal: (section: 'foods' | 'meals') => void;
}

const FoodSearchResultRow: React.FC<FoodSearchResultRowProps> = ({
  row,
  selection,
  profileId,
  favoriteKeys,
  favoriteGold,
  accentColor,
  textMuted,
  loadingFoodId,
  isMealBuilderMode,
  ownershipFilter,
  onResetOwnershipFilter,
  getProviderColor,
  onSelectFood,
  onSelectOnlineFood,
  onSelectProvider,
  onShowAllLocal,
}) => {
  switch (row.type) {
    case 'food':
      return (
        <FoodResultRow
          item={row.food}
          profileId={profileId}
          isFavorite={favoriteKeys.has(landingKey('food', row.food.id))}
          favoriteGold={favoriteGold}
          onSelect={onSelectFood}
          selection={selection}
        />
      );
    case 'meal':
      return (
        <MealLibraryRow
          meal={row.meal}
          card
          isFavorite={favoriteKeys.has(landingKey('meal', row.meal.id))}
          onPress={() => onSelectFood(mealToFoodInfo(row.meal))}
        />
      );
    case 'online':
      return (
        <OnlineResultRow
          item={row.online}
          providerId={row.providerId}
          accentColor={accentColor}
          loadingFoodId={loadingFoodId}
          getProviderColor={getProviderColor}
          onSelect={onSelectOnlineFood}
        />
      );
    case 'online-top':
      return (
        <OnlineResultRow
          item={row.online}
          badge={row.providerName}
          providerId={row.providerId}
          accentColor={accentColor}
          loadingFoodId={loadingFoodId}
          getProviderColor={getProviderColor}
          onSelect={onSelectOnlineFood}
        />
      );
    case 'show-all':
      return (
        <ShowAllProviderRow
          provider={row.provider}
          count={row.count}
          accentColor={accentColor}
          onSelectProvider={onSelectProvider}
        />
      );
    case 'show-all-local':
      return (
        <ShowAllLocalRow
          section={row.section}
          count={row.count}
          accentColor={accentColor}
          onShowAll={onShowAllLocal}
        />
      );
    case 'provider-skeleton':
      return <ProviderSkeletonRow textMuted={textMuted} />;
    case 'local-status':
      return (
        <LocalStatusRow
          pending={row.pending}
          isMealBuilderMode={isMealBuilderMode}
          accentColor={accentColor}
          ownershipFilter={ownershipFilter}
          onResetOwnershipFilter={onResetOwnershipFilter}
        />
      );
  }
};

export default FoodSearchResultRow;
