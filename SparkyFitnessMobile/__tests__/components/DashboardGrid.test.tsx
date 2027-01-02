import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import DashboardGrid from '../../src/components/dashboard/DashboardGrid';
import { newDashboardCard } from '../../src/utils/dashboardLayout';

describe('DashboardGrid', () => {
  it('collapses empty row gaps on the live dashboard without rendering spacer views', () => {
    const cards = [
      newDashboardCard('macros', 0),
      newDashboardCard('hydration', 4),
    ];

    const { toJSON } = render(
      <DashboardGrid
        cards={cards}
        wide={false}
        renderCard={(card) => <Text>{card.cardKey}</Text>}
      />
    );

    const rendered = toJSON();
    // Only the two card bands render — no 96dp empty-row spacer bands between rows 0 and 4.
    expect(Array.isArray(rendered) ? rendered.length : 1).toBe(2);
    expect(screen.getByText('macros')).toBeOnTheScreen();
    expect(screen.getByText('hydration')).toBeOnTheScreen();
  });

  it('preserves empty row gap bands in the page editor when onBandLayout is provided', () => {
    const cards = [
      newDashboardCard('macros', 0),
      newDashboardCard('hydration', 4),
    ];
    const onBandLayout = jest.fn();

    render(
      <DashboardGrid
        cards={cards}
        wide={false}
        onBandLayout={onBandLayout}
        renderCard={(card) => <Text>{card.cardKey}</Text>}
      />
    );

    expect(screen.getByTestId('dashboard-editor-band-0')).toBeOnTheScreen();
    expect(screen.getByTestId('dashboard-editor-band-1')).toBeOnTheScreen();
    expect(screen.getByTestId('dashboard-editor-band-4')).toBeOnTheScreen();
  });

  it('skips grid bands whose cards all render null', () => {
    const cards = [
      newDashboardCard('macros', 0),
      newDashboardCard('activityHeart', 2),
      newDashboardCard('hydration', 5),
    ];

    render(
      <DashboardGrid
        cards={cards}
        wide={false}
        renderCard={(card) =>
          card.cardKey === 'activityHeart' ? null : <Text>{card.cardKey}</Text>
        }
      />
    );

    expect(screen.getByText('macros')).toBeOnTheScreen();
    expect(screen.queryByText('activityHeart')).toBeNull();
    expect(screen.getByText('hydration')).toBeOnTheScreen();
  });
});
