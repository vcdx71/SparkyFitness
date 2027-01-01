import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  CARB_DISPLAY_BASES,
  DEFAULT_FOOD_QUANTITY_MODE,
  DEFAULT_NUTRIENT_DISPLAY_MODE,
  FOOD_QUANTITY_MODES,
  FOOD_SERVING_UNITS,
  NUTRIENT_DISPLAY_MODES,
  type CarbDisplayBasis,
  type FoodQuantityMode,
  type FoodServingUnitPreference,
  type NutrientDisplayMode,
} from '@workspace/shared';
import { updatePreferences } from '../services/api/preferencesApi';
import type { UserPreferences } from '../types/preferences';
import { preferencesQueryKey } from './queryKeys';
import { usePreferences } from './usePreferences';

/**
 * The account's food logging defaults (#3929, #2435, #2792), read from the
 * cached preferences. A server older than these settings sends none of them,
 * and a value this app does not know reads as the default, so the long-standing
 * behaviour applies.
 */
export function useFoodLoggingPreferences(): {
  quantityMode: FoodQuantityMode;
  carbDisplayBasis: CarbDisplayBasis;
  foodServingUnit: FoodServingUnitPreference;
  nutrientDisplayMode: NutrientDisplayMode;
  setNutrientDisplayMode: (mode: NutrientDisplayMode) => void;
  shareFoodsPublic: boolean;
  shareExercisesPublic: boolean;
} {
  const { preferences } = usePreferences();
  const queryClient = useQueryClient();

  const nutrientDisplayMode =
    NUTRIENT_DISPLAY_MODES.find(
      (mode) => mode === preferences?.nutrient_display_mode
    ) ?? DEFAULT_NUTRIENT_DISPLAY_MODE;

  const setNutrientDisplayMode = useCallback(
    (mode: NutrientDisplayMode) => {
      queryClient.setQueryData<UserPreferences | undefined>(
        preferencesQueryKey,
        (prev) => (prev ? { ...prev, nutrient_display_mode: mode } : prev)
      );
      void updatePreferences({ nutrient_display_mode: mode })
        .then((updated) => {
          queryClient.setQueryData<UserPreferences>(
            preferencesQueryKey,
            updated
          );
        })
        .catch(() => {
          // Keep optimistic UI state on transient offline/older-server errors.
        });
    },
    [queryClient]
  );

  return {
    quantityMode:
      FOOD_QUANTITY_MODES.find(
        (mode) => mode === preferences?.default_food_quantity_mode
      ) ?? DEFAULT_FOOD_QUANTITY_MODE,
    carbDisplayBasis:
      CARB_DISPLAY_BASES.find((b) => b === preferences?.carb_display_basis) ??
      'total',
    foodServingUnit:
      FOOD_SERVING_UNITS.find(
        (u) => u === preferences?.default_food_serving_unit
      ) ?? 'metric',
    nutrientDisplayMode,
    setNutrientDisplayMode,
    shareFoodsPublic: preferences?.default_food_share_public === true,
    shareExercisesPublic: preferences?.default_exercise_share_public === true,
  };
}
