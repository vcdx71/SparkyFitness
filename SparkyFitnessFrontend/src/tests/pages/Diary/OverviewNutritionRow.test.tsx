import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import OverviewNutritionRow, {
  type OverviewMealRowItem,
} from '@/pages/Diary/OverviewNutritionRow';
import type { DayTotals } from '@/pages/Diary/NutritionSummaryCard';
import type { ExpandedGoals } from '@/types/goals';
import type { FoodEntry } from '@/types/food';
import type { MealTotals } from '@/types/meal';
import type { UserCustomNutrient } from '@/types/customNutrient';

jest.mock('react-i18next', () =>
  jest.requireActual('@/tests/mocks/reactI18next')
);

interface MockNutrientDisplayPreference {
  id: string;
  user_id: string;
  view_group: string;
  platform: 'desktop' | 'mobile';
  visible_nutrients: string[];
}

let mockNutrientDisplayPreferences: MockNutrientDisplayPreference[] = [];
let mockShowNetCarbs = false;

jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => ({
    energyUnit: 'kcal',
    convertEnergy: (val: number) => val,
    showNetCarbs: mockShowNetCarbs,
    nutrientDisplayPreferences: mockNutrientDisplayPreferences,
  }),
}));

jest.mock('@/hooks/use-mobile', () => ({
  useIsMobile: () => false,
}));

jest.mock('@/hooks/Settings/useFoodLoggingPreferences', () => ({
  useFoodLoggingPreferences: () => ({
    nutrientDisplayMode: 'consumed',
    setNutrientDisplayMode: jest.fn(),
    carbDisplayBasis: 'total',
  }),
}));

jest.mock('@/hooks/Diary/useFoodEntries', () => ({
  useCopyAllFoodEntriesFromYesterdayMutation: () => ({
    mutate: jest.fn(),
    dialog: null,
    isPending: false,
  }),
}));

const makeMealTotals = (overrides: Partial<MealTotals> = {}): MealTotals => ({
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  dietary_fiber: 0,
  sugars: 0,
  sodium: 0,
  cholesterol: 0,
  saturated_fat: 0,
  monounsaturated_fat: 0,
  polyunsaturated_fat: 0,
  trans_fat: 0,
  potassium: 0,
  vitamin_a: 0,
  vitamin_c: 0,
  iron: 0,
  calcium: 0,
  caffeine_mg: 0,
  water_ml: 0,
  alcohol_g: 0,
  added_sugars: 0,
  ...overrides,
});

const baseDayTotals: DayTotals = {
  calories: 1850,
  protein: 140,
  carbs: 190,
  fat: 62.5,
  dietary_fiber: 28,
  saturated_fat: 18.4,
  sodium: 1950,
  sugars: 32,
  custom_nutrients: { 'Omega-3': 2.5 },
};

const baseGoals = {
  calories: 2200,
  protein: 160,
  carbs: 220,
  fat: 70,
  dietary_fiber: 30,
  saturated_fat: 20,
  sodium: 2300,
  custom_nutrients: { 'Omega-3': 3 },
} as unknown as ExpandedGoals;

const sampleEntry = {
  id: 'entry-1',
  food_name: 'Scrambled Eggs',
  entry_date: '2026-12-31',
} as FoodEntry;

const sampleCustomNutrients: UserCustomNutrient[] = [
  {
    id: 'cn-1',
    user_id: 'u1',
    name: 'Omega-3',
    unit: 'g',
    aliases: [],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
];

const sampleMeals: OverviewMealRowItem[] = [
  {
    id: 'breakfast',
    name: 'Breakfast',
    type: 'breakfast',
    calories: 540,
    totals: makeMealTotals({
      calories: 540,
      protein: 36,
      carbs: 42,
      fat: 24.5,
      dietary_fiber: 6,
      saturated_fat: 7.2,
      sodium: 680,
      custom_nutrients: { 'Omega-3': 1.2 },
    }),
    entries: [sampleEntry],
  },
  {
    id: 'lunch',
    name: 'Lunch',
    type: 'lunch',
    calories: 0,
    totals: makeMealTotals(),
    entries: [],
  },
];

describe('OverviewNutritionRow nutrient display preferences', () => {
  beforeEach(() => {
    mockNutrientDisplayPreferences = [];
    mockShowNetCarbs = false;
  });

  it('shows configured quick_info nutrients per meal including fat and custom nutrients', () => {
    mockNutrientDisplayPreferences = [
      {
        id: 'pref-qi',
        user_id: 'u1',
        view_group: 'quick_info',
        platform: 'desktop',
        visible_nutrients: ['calories', 'fat', 'saturated_fat', 'Omega-3'],
      },
    ];

    render(
      <OverviewNutritionRow
        selectedDate="2026-12-31"
        dayTotals={baseDayTotals}
        goals={baseGoals}
        meals={sampleMeals}
        customNutrients={sampleCustomNutrients}
        onOpenNutritionDetails={jest.fn()}
        onOpenMeal={jest.fn()}
      />
    );

    const breakfastNutrients = screen.getByTestId(
      'overview-meal-nutrients-breakfast'
    );
    expect(breakfastNutrients).toHaveTextContent('Fat');
    expect(breakfastNutrients).toHaveTextContent('24.5g');
    expect(breakfastNutrients).toHaveTextContent('7.2g');
    expect(breakfastNutrients).toHaveTextContent('Omega-3');
    expect(breakfastNutrients).toHaveTextContent('1.2g');
    expect(breakfastNutrients).not.toHaveTextContent('Protein');

    // Empty meals do not show a noisy row of zeros
    expect(
      screen.queryByTestId('overview-meal-nutrients-lunch')
    ).not.toBeInTheDocument();
  });

  it('honors configured summary nutrients in the Calories & macros card', () => {
    mockNutrientDisplayPreferences = [
      {
        id: 'pref-sum',
        user_id: 'u1',
        view_group: 'summary',
        platform: 'desktop',
        visible_nutrients: ['calories', 'fat', 'saturated_fat', 'sodium'],
      },
    ];

    render(
      <OverviewNutritionRow
        selectedDate="2026-12-31"
        dayTotals={baseDayTotals}
        goals={baseGoals}
        meals={sampleMeals}
        onOpenNutritionDetails={jest.fn()}
        onOpenMeal={jest.fn()}
      />
    );

    const summaryGrid = screen.getByTestId('overview-summary-nutrients');
    expect(summaryGrid).toHaveTextContent('Fat');
    expect(summaryGrid).toHaveTextContent('62.5g');
    expect(summaryGrid).toHaveTextContent('18.4g');
    expect(summaryGrid).toHaveTextContent('Sodium');
    expect(summaryGrid).toHaveTextContent('1950mg');
    expect(summaryGrid).not.toHaveTextContent('Protein');
  });

  it('hides meal calorie total when calories is excluded from quick_info', () => {
    mockNutrientDisplayPreferences = [
      {
        id: 'pref-qi-nocal',
        user_id: 'u1',
        view_group: 'quick_info',
        platform: 'desktop',
        visible_nutrients: ['fat', 'protein'],
      },
    ];

    render(
      <OverviewNutritionRow
        selectedDate="2026-12-31"
        dayTotals={baseDayTotals}
        goals={baseGoals}
        meals={sampleMeals}
        onOpenNutritionDetails={jest.fn()}
        onOpenMeal={jest.fn()}
      />
    );

    const breakfastNutrients = screen.getByTestId(
      'overview-meal-nutrients-breakfast'
    );
    expect(breakfastNutrients).toHaveTextContent('24.5g');
    expect(breakfastNutrients).toHaveTextContent('36g');
    expect(screen.queryByText(/540/)).not.toBeInTheDocument();
  });

  it('preserves the meal icon badge even when entries have food images', () => {
    const breakfast = sampleMeals[0];
    if (!breakfast) throw new Error('Expected breakfast fixture');
    const mealsWithPhotos: OverviewMealRowItem[] = [
      {
        ...breakfast,
        entries: [
          {
            ...sampleEntry,
            images: ['https://example.com/milk.jpg'],
          } as FoodEntry,
        ],
      },
    ];

    render(
      <OverviewNutritionRow
        selectedDate="2026-12-31"
        dayTotals={baseDayTotals}
        goals={baseGoals}
        meals={mealsWithPhotos}
        customNutrients={sampleCustomNutrients}
        onOpenNutritionDetails={jest.fn()}
        onOpenMeal={jest.fn()}
      />
    );

    const iconBadge = screen.getByTestId('overview-meal-icon-breakfast');
    expect(iconBadge).toHaveTextContent('☕');
    expect(iconBadge.querySelector('img')).toBeNull();
  });
});
