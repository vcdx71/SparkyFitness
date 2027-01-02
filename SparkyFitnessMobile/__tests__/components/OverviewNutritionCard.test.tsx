import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import OverviewNutritionCard from '../../src/components/OverviewNutritionCard';
import { initializeI18n } from '../../src/localization/i18n';
import type { DailySummary } from '../../src/types/dailySummary';

jest.mock('../../src/components/ProgressRing', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: ({ size }: { size: number }) => (
      <View
        testID="overview-progress-ring"
        style={{ width: size, height: size }}
      />
    ),
  };
});

jest.mock('../../src/hooks/useEnergyUnit', () => ({
  useEnergyUnit: () => 'kcal',
}));

const mockSetDisplayMode = jest.fn();
jest.mock('../../src/hooks/useFoodLoggingPreferences', () => ({
  useFoodLoggingPreferences: () => ({
    quantityMode: 'current',
    carbDisplayBasis: 'total',
    foodServingUnit: 'metric',
    nutrientDisplayMode: 'consumed',
    setNutrientDisplayMode: mockSetDisplayMode,
    shareFoodsPublic: false,
    shareExercisesPublic: false,
  }),
}));

const sampleSummary = {
  date: '2026-12-31',
  calorieBalance: {
    eaten: 1850,
    burned: 237,
    remaining: 240,
    goal: 1853,
    net: 1613,
    progress: 89,
    bmr: 1700,
    exerciseSource: 'exercise',
    tdeeProjection: null,
  },
  protein: { consumed: 155, goal: 150 },
  carbs: { consumed: 190, goal: 200 },
  fat: { consumed: 55, goal: 55 },
  fiber: { consumed: 39, goal: 25 },
  foodEntries: [],
  supplementTotals: { custom_nutrients: {} },
  goals: { protein: 150, carbs: 200, fat: 55, dietary_fiber: 25 },
  customNutrientTotals: {},
  customNutrientGoals: {},
} as unknown as DailySummary;

beforeAll(async () => {
  await initializeI18n('en');
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('OverviewNutritionCard', () => {
  it('renders unified ring, Eaten/Exercise/Budget stats, macro bars, and footer', () => {
    const onOpenDetails = jest.fn();
    render(
      <OverviewNutritionCard
        summary={sampleSummary}
        nutrientKeys={['protein', 'carbs', 'fat', 'dietary_fiber']}
        customNutrients={[]}
        showNetCarbs={false}
        onOpenDetails={onOpenDetails}
      />
    );

    expect(screen.getByText('Calories & macros')).toBeOnTheScreen();
    expect(screen.getByText('1,850')).toBeOnTheScreen();
    expect(screen.getByText('240')).toBeOnTheScreen();
    expect(screen.getByText('Remaining')).toBeOnTheScreen();
    expect(screen.getByText('+237')).toBeOnTheScreen();
    expect(screen.getByText('2,090')).toBeOnTheScreen();
    expect(screen.getByText('155g')).toBeOnTheScreen();
    expect(screen.getByText('190g')).toBeOnTheScreen();
    expect(screen.getByText('55g')).toBeOnTheScreen();
    expect(screen.getByText('39g')).toBeOnTheScreen();
    expect(screen.getByText('Net: 1,613 kcal')).toBeOnTheScreen();
    expect(screen.getByText('P 33% · C 41% · F 26%')).toBeOnTheScreen();

    fireEvent.press(screen.getByTestId('overview-nutrition-card'));
    expect(onOpenDetails).toHaveBeenCalledTimes(1);
  });

  it('opens NutrientTrends directly when an individual nutrient bar is tapped', () => {
    const onOpenDetails = jest.fn();
    const onOpenNutrient = jest.fn();
    render(
      <OverviewNutritionCard
        summary={sampleSummary}
        nutrientKeys={['protein', 'carbs']}
        customNutrients={[]}
        showNetCarbs={false}
        onOpenDetails={onOpenDetails}
        onOpenNutrient={onOpenNutrient}
      />
    );

    fireEvent.press(screen.getByTestId('dashboard-nutrient-protein'), {
      stopPropagation: jest.fn(),
    });
    expect(onOpenNutrient).toHaveBeenCalledWith(
      expect.objectContaining({
        nutrientKey: 'protein',
        initialDay: '2026-12-31',
      })
    );
    expect(onOpenDetails).not.toHaveBeenCalled();
  });

  it('cycles View: Eaten -> View: Left -> View: Both without navigating away', () => {
    const onOpenDetails = jest.fn();
    render(
      <OverviewNutritionCard
        summary={sampleSummary}
        nutrientKeys={['protein', 'carbs']}
        customNutrients={[]}
        showNetCarbs={false}
        onOpenDetails={onOpenDetails}
      />
    );

    const viewBtn = screen.getByTestId('overview-nutrition-view-mode');
    expect(screen.getByText('View: Eaten')).toBeOnTheScreen();

    fireEvent.press(viewBtn, { stopPropagation: jest.fn() });
    expect(mockSetDisplayMode).toHaveBeenCalledWith('remaining');
    expect(screen.getByText('View: Left')).toBeOnTheScreen();
    expect(screen.getByText('240')).toBeOnTheScreen();
    expect(screen.getByText('10g left')).toBeOnTheScreen();

    fireEvent.press(viewBtn, { stopPropagation: jest.fn() });
    expect(mockSetDisplayMode).toHaveBeenCalledWith('both');
    expect(screen.getByText('View: Both')).toBeOnTheScreen();
    expect(screen.getByText('155 / 150g')).toBeOnTheScreen();
    expect(onOpenDetails).not.toHaveBeenCalled();
  });
});
