import i18n, { initializeI18n } from '../../src/localization/i18n';
import { buildWeeklyReportSummary } from '../../src/utils/weeklyReportSummary';

beforeAll(async () => {
  await initializeI18n('en');
});

describe('buildWeeklyReportSummary', () => {
  it('computes area scores, macro bars, period comparisons, wins, and focuses', () => {
    const summary = buildWeeklyReportSummary({
      startDate: '2026-12-25',
      endDate: '2026-12-31',
      rangeDays: 7,
      currentData: {
        nutritionData: [
          {
            date: '2026-12-29',
            calories: 2050,
            protein: 165,
            carbs: 190,
            fat: 65,
          },
          {
            date: '2026-12-30',
            calories: 1980,
            protein: 170,
            carbs: 185,
            fat: 60,
          },
          {
            date: '2026-12-31',
            calories: 2020,
            protein: 160,
            carbs: 195,
            fat: 62,
          },
        ],
        exerciseEntries: [
          { entry_date: '2026-12-26', duration_minutes: 45 },
          { entry_date: '2026-12-28', duration_minutes: 50 },
          { entry_date: '2026-12-30', duration_minutes: 40 },
        ],
        measurementData: [
          {
            entry_date: '2026-12-29',
            weight: 82.0,
            steps: 8800,
            resting_heart_rate: 56,
          },
          {
            entry_date: '2026-12-30',
            weight: 81.8,
            steps: 9200,
            resting_heart_rate: 55,
          },
        ],
        sleepAnalyticsData: [
          { date: '2026-12-29', total_sleep_hours: 7.6, sleep_score: 84 },
          { date: '2026-12-30', total_sleep_hours: 7.8, sleep_score: 88 },
        ],
        medicationEntries: [
          { status: 'taken' },
          { status: 'taken' },
          { status: 'skipped' },
        ],
      },
      priorData: {
        nutritionData: [
          {
            date: '2026-12-22',
            calories: 2200,
            protein: 140,
            carbs: 210,
            fat: 75,
          },
        ],
        exerciseEntries: [{ entry_date: '2026-12-22', duration_minutes: 30 }],
        measurementData: [
          {
            entry_date: '2026-12-22',
            weight: 82.5,
            steps: 7000,
            resting_heart_rate: 58,
          },
        ],
        sleepAnalyticsData: [
          { date: '2026-12-22', total_sleep_hours: 6.9, sleep_score: 74 },
        ],
      },
      goalData: {
        '2026-12-29': { calories: 2000, protein: 160 } as never,
        '2026-12-30': { calories: 2000, protein: 160 } as never,
        '2026-12-31': { calories: 2000, protein: 160 } as never,
      },
      moodData: [],
      showMedications: true,
      energyUnit: 'kcal',
      energyLabel: 'kcal',
      weightUnit: 'lbs',
      locale: 'en-US',
      t: i18n.t.bind(i18n),
    });

    expect(summary.overallScore).not.toBeNull();
    expect(summary.areas.map((a) => a.id)).toEqual([
      'nutrition',
      'training',
      'sleep',
      'mood',
      'medications',
    ]);
    expect(summary.hasMacroData).toBe(true);
    expect(summary.macroChartData).toHaveLength(7);
    expect(summary.comparisons.map((c) => c.id)).toEqual(
      expect.arrayContaining([
        'calories',
        'protein',
        'sleep',
        'steps',
        'weight',
        'rhr',
        'workouts',
      ])
    );
    expect(summary.wins.length).toBeGreaterThan(0);
    expect(summary.focuses.length).toBeGreaterThan(0);
  });

  it('handles empty data cleanly without crashing', () => {
    const summary = buildWeeklyReportSummary({
      startDate: '2026-12-25',
      endDate: '2026-12-31',
      rangeDays: 7,
      showMedications: false,
      energyUnit: 'kcal',
      energyLabel: 'kcal',
      weightUnit: 'kg',
      locale: 'en-US',
      t: i18n.t.bind(i18n),
    });

    expect(summary.overallScore).toBeNull();
    expect(summary.areas.map((a) => a.id)).toEqual([
      'nutrition',
      'training',
      'sleep',
      'mood',
    ]);
    expect(summary.hasMacroData).toBe(false);
  });

  it('reads camelCase /api/reports sleepAnalyticsData fields (seconds + sleepScore)', () => {
    const summary = buildWeeklyReportSummary({
      startDate: '2026-12-25',
      endDate: '2026-12-31',
      rangeDays: 7,
      currentData: {
        sleepAnalyticsData: [
          {
            date: '2026-12-29',
            timeAsleep: 7.5 * 3600,
            totalSleepDuration: 8.1 * 3600,
            sleepScore: 86,
          },
          {
            date: '2026-12-30',
            timeAsleep: 0,
            totalSleepDuration: 8.0 * 3600,
            sleepScore: null,
            sparkySleepScore: 90,
          },
        ],
      },
      priorData: {
        sleepAnalyticsData: [
          {
            date: '2026-12-22',
            timeAsleep: 7.0 * 3600,
            totalSleepDuration: 7.4 * 3600,
            sleepScore: 78,
          },
        ],
      },
      showMedications: false,
      energyUnit: 'kcal',
      energyLabel: 'kcal',
      weightUnit: 'lbs',
      locale: 'en-US',
      t: i18n.t.bind(i18n),
    });

    const sleepArea = summary.areas.find((a) => a.id === 'sleep');
    expect(sleepArea?.score).toBe(88);
    const sleepComparison = summary.comparisons.find((c) => c.id === 'sleep');
    expect(sleepComparison).toMatchObject({
      valueText: '7.8',
      delta: 0.8,
    });
  });
});
