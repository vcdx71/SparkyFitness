import { render, screen } from '@testing-library/react-native';
import DashboardPageBar from '../../src/components/dashboard/DashboardPageBar';
import { initializeI18n } from '../../src/localization/i18n';
import type { DashboardPage } from '../../src/utils/dashboardLayout';

const pages: DashboardPage[] = [
  { id: 'home', name: '', icon: { type: 'emoji', value: '🏠' }, cards: [] },
  {
    id: 'training',
    name: 'Training',
    icon: { type: 'emoji', value: '🏃' },
    cards: [],
  },
];

beforeAll(async () => {
  await initializeI18n('en');
});

describe('DashboardPageBar', () => {
  it('defaults to icon-only mode without rendering visible page names', () => {
    render(
      <DashboardPageBar
        pages={pages}
        selectedId="home"
        onSelect={jest.fn()}
        onEdit={jest.fn()}
      />
    );

    expect(screen.getByText('🏠')).toBeOnTheScreen();
    expect(screen.getByText('🏃')).toBeOnTheScreen();
    expect(screen.getByTestId('page-bar-indicator-home')).toBeOnTheScreen();
    expect(screen.queryByTestId('page-bar-indicator-training')).toBeNull();
    expect(screen.queryByText('Home')).toBeNull();
    expect(screen.queryByText('Training')).toBeNull();
  });

  it('renders text-only labels when display is text', () => {
    render(
      <DashboardPageBar
        pages={pages}
        selectedId="training"
        display="text"
        onSelect={jest.fn()}
        onEdit={jest.fn()}
      />
    );

    expect(screen.getByText('Home')).toBeOnTheScreen();
    expect(screen.getByText('Training')).toBeOnTheScreen();
    expect(screen.queryByText('🏠')).toBeNull();
    expect(screen.queryByText('🏃')).toBeNull();
  });

  it('renders both icons and labels when display is both', () => {
    render(
      <DashboardPageBar
        pages={pages}
        selectedId="home"
        display="both"
        onSelect={jest.fn()}
        onEdit={jest.fn()}
      />
    );

    expect(screen.getByText('🏠')).toBeOnTheScreen();
    expect(screen.getByText('🏃')).toBeOnTheScreen();
    expect(screen.getByText('Home')).toBeOnTheScreen();
    expect(screen.getByText('Training')).toBeOnTheScreen();
  });
});
