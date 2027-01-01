import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import DashboardGrid from '../../src/components/dashboard/DashboardGrid';
import { newDashboardCard } from '../../src/utils/dashboardLayout';

describe('DashboardGrid', () => {
  it('collapses empty row gaps left behind after removing or moving cards', () => {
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
    expect(screen.getByTestId('dashboard-editor-band-4')).toBeOnTheScreen();
    expect(screen.queryByTestId('dashboard-editor-band-1')).toBeNull();
    expect(screen.queryByTestId('dashboard-editor-band-2')).toBeNull();
    expect(screen.queryByTestId('dashboard-editor-band-3')).toBeNull();
  });

  it('skips grid bands whose cards all render null', () => {
    const cards = [
      newDashboardCard('macros', 0),
      newDashboardCard('activityHeart', 2),
      newDashboardCard('hydration', 5),
    ];
    const onBandLayout = jest.fn();

    render(
      <DashboardGrid
        cards={cards}
        wide={false}
        onBandLayout={onBandLayout}
        renderCard={(card) =>
          card.cardKey === 'activityHeart' ? null : <Text>{card.cardKey}</Text>
        }
      />
    );

    expect(screen.getByTestId('dashboard-editor-band-0')).toBeOnTheScreen();
    expect(screen.queryByTestId('dashboard-editor-band-2')).toBeNull();
    expect(screen.getByTestId('dashboard-editor-band-5')).toBeOnTheScreen();
  });
});
