import type React from 'react';
import { useState, useMemo, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, Outlet, useNavigate } from 'react-router-dom';
import { debug, info, error } from '@/utils/logging';
import {
  LayoutGrid,
  Activity, // Used for Check-In
  BarChart3,
  Settings as SettingsIcon,
  LogOut,
  Pill, // Used for Medications
  Shield,
  Plus,
  Menu,
  Droplet,
  Dumbbell,
  Coffee, // Used for Breakfast
  Sandwich, // Used for Lunch
  Cookie, // Used for Snacks
  UtensilsCrossed, // Used for Dinner
  Salad, // Used for Food Log
  BookOpen, // Used for the docs link
  Languages, // Used for the translation link
  HeartPulse, // Used for the delegate-only Symptoms page
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

import SparkyChat from '../pages/Chat/SparkyChat';
import AddComp from '@/layouts/AddComp';
import { addDays, todayInZone } from '@workspace/shared';
import { SidebarNav, type NavEntry, type NavSection } from './SidebarNav';
import { MobileNavDrawer } from './MobileNavDrawer';
import {
  MobileFloatingDock,
  type MobileQuickLogAction,
} from './MobileFloatingDock';
import ThemeToggle from '@/components/ThemeToggle';
import GlobalSyncButton from '@/components/GlobalSyncButton';
import ProfileSwitcher from '@/components/ProfileSwitcher';
import GitHubStarCounter from '@/components/GitHubStarCounter';
import GitHubSponsorButton from '@/components/GitHubSponsorButton';
import HeaderLinkPill from '@/components/HeaderLinkPill';
import GlobalNotificationIcon from '@/components/GlobalNotificationIcon';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { useChatbotVisibility } from '@/contexts/ChatbotVisibilityContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { useActiveAIService } from '@/hooks/AI/useAIServiceSettings';
import {
  useCoachesAvailable,
  useCoachUnread,
} from '@/hooks/Coaches/useCoaches';
import { useMealTypes } from '@/hooks/Diary/useMealTypes';
import { useCurrentVersionQuery } from '@/hooks/useGeneralQueries';
import { useCycleSettings } from '@/hooks/useCycle';
import { useHiddenWebTabs } from '@/hooks/Settings/useHiddenWebTabs';
import { useWebFeatures } from '@/hooks/Settings/useWebFeatures';
import {
  WEB_TAB_GROUPS,
  visibleModuleTabs,
  webTabGroupLabel,
} from '@/constants/webTabs';
import { AchievementNews } from '@/components/Achievements/AchievementNews';
import { useAchievementsAvailable } from '@/hooks/Achievements/useAchievements';
import { useChallengesAvailable } from '@/hooks/Challenges/useChallenges';
import { useSocialStatus } from '@/hooks/Social/useSocial';
import { useLoggingStreak } from '@/hooks/useLoggingStreak';
import { cn } from '@/lib/utils';
import { AccountNoticeBanner } from '@/components/Account/AccountNoticeBanner';

const SHOW_SPONSOR_BUTTON = true;

interface AddCompItem {
  value: string;
  label: string;
  icon: LucideIcon;
  fullWidth?: boolean;
}

/** A tab stays highlighted on its own sub-pages (e.g. /exercises/training-programs). */
const isTabActive = (pathname: string, tab: string): boolean =>
  pathname === tab || (tab !== '/' && pathname.startsWith(`${tab}/`));

interface MainLayoutProps {
  onShowAboutDialog: () => void;
  onShowNewReleaseDialog: () => void;
  onStartOnboarding?: () => void;
}

const MainLayout: React.FC<MainLayoutProps> = ({
  onShowAboutDialog,
  onShowNewReleaseDialog,
  onStartOnboarding,
}) => {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const {
    isActingOnBehalf,
    hasPermission,
    hasWritePermission,
    activeUserName,
  } = useActiveUser();
  const {
    getDateRelationToToday,
    loggingLevel,
    timezone,
    formatDateInUserTimezone,
  } = usePreferences();
  const { appearance, setNavLayout } = useTheme();
  const useSidebarShell = appearance.navLayout !== 'topbar';
  const mobileNavStyle = appearance.mobileNavStyle;
  const isTopDrawerMobile = mobileNavStyle === 'drawer';
  const { toggleChat, isChatOpen, openCoachChat } = useChatbotVisibility();
  const { data: activeAiService } = useActiveAIService(!!user);
  const coachesAvailable = useCoachesAvailable();
  const { data: coachUnread } = useCoachUnread();
  const sparkyAvailable =
    Boolean(activeAiService && Object.keys(activeAiService).length > 0) ||
    coachesAvailable;
  const sparkyUnreadCount = coachesAvailable ? (coachUnread?.total ?? 0) : 0;
  const newestUnreadCoachId = coachesAvailable
    ? [...(coachUnread?.by_coach ?? [])].sort((a, b) =>
        b.latest_at.localeCompare(a.latest_at)
      )[0]?.coach_id
    : undefined;
  const handleOpenSparkyChat = useCallback(() => {
    if (!isChatOpen && newestUnreadCoachId) {
      openCoachChat(newestUnreadCoachId);
    } else {
      toggleChat();
    }
  }, [isChatOpen, newestUnreadCoachId, openCoachChat, toggleChat]);
  const showMobileFloatingSparky =
    sparkyAvailable && appearance.mobileFloatingSparky && !isChatOpen;
  debug(loggingLevel, 'MainLayout: Component rendered.');

  const { data: appVersion } = useCurrentVersionQuery();
  const { data: loggingStreak } = useLoggingStreak(
    !isActingOnBehalf && appearance.streakBadge !== 'off'
  );
  const [isMealTypeSelectOpen, setIsMealTypeSelectOpen] = useState(false);
  const [drawerOpenedAtPath, setDrawerOpenedAtPath] = useState<string | null>(
    null
  );
  const [isTabletViewport, setIsTabletViewport] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(min-width: 768px) and (max-width: 1023px)').matches
      : false
  );
  const [tabletExpandedOverride, setTabletExpandedOverride] = useState<
    boolean | null
  >(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');
    const handleChange = (e: MediaQueryListEvent) => {
      setIsTabletViewport(e.matches);
      setTabletExpandedOverride(null);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const isSidebarCollapsed = isTabletViewport
    ? tabletExpandedOverride !== null
      ? !tabletExpandedOverride
      : true
    : appearance.navLayout === 'collapsed';

  const handleToggleSidebarCollapse = useCallback(() => {
    if (isTabletViewport) {
      setTabletExpandedOverride((prev) => (prev === null ? true : !prev));
      return;
    }
    setNavLayout(
      appearance.navLayout === 'collapsed' ? 'sidebar' : 'collapsed'
    );
  }, [isTabletViewport, appearance.navLayout, setNavLayout]);

  // Fetch meal types for quick log menu
  const { data: mealTypes } = useMealTypes();

  // Optional features that are on (Settings > Features) and the main tabs the
  // owner turned off (Settings > Tabs; none while acting for someone else,
  // whose bar follows their permissions). Cycle settings give its label.
  const { isEnabled: isFeatureOn } = useWebFeatures();
  const { data: cycleSettings } = useCycleSettings();
  const { hidden: hiddenWebTabs } = useHiddenWebTabs();
  // Challenges show while the admin switch is on, on the owner's own account.
  const { available: challengesAvailable } = useChallengesAvailable();
  const socialStatus = useSocialStatus();
  const socialAvailable = socialStatus.data?.enabled === true;
  const achievementsAvailable = useAchievementsAvailable();
  const streakCard = (() => {
    if (!loggingStreak || isActingOnBehalf) return null;
    const { current, longest } = loggingStreak;
    const sinceDay =
      current > 0 ? addDays(todayInZone(timezone), -(current - 1)) : null;
    const sinceLabel = sinceDay
      ? formatDateInUserTimezone(sinceDay, 'MMM d')
      : null;
    return {
      current,
      longest,
      sinceLabel,
      targetPath: achievementsAvailable ? '/achievements' : '/reports',
    };
  })();
  const moduleTabs = useMemo(
    () =>
      visibleModuleTabs(
        t,
        hiddenWebTabs,
        isFeatureOn,
        cycleSettings,
        challengesAvailable,
        socialAvailable,
        achievementsAvailable
      ),
    [
      t,
      hiddenWebTabs,
      isFeatureOn,
      cycleSettings,
      challengesAvailable,
      socialAvailable,
      achievementsAvailable,
    ]
  );

  const handleSignOut = async () => {
    info(loggingLevel, 'MainLayout: Attempting to sign out.');
    try {
      await signOut();
      toast({
        title: t('common.success', 'Success'),
        description: t('auth.signedOut', 'Signed out successfully'),
      });
      navigate('/login'); // Navigate to login page after sign out
    } catch (err) {
      error(loggingLevel, 'MainLayout: Sign out error:', err);
      toast({
        title: t('common.error', 'Error'),
        description: t('auth.signOutFailed', 'Failed to sign out'),
        variant: 'destructive',
      });
    }
  };

  // Map meal type names to icons
  const getMealTypeIcon = useCallback((name: string): LucideIcon => {
    const lowerName = name.toLowerCase();
    switch (lowerName) {
      case 'breakfast':
        return Coffee;
      case 'lunch':
        return Sandwich;
      case 'dinner':
        return UtensilsCrossed;
      case 'snacks':
        return Cookie;
      default:
        return UtensilsCrossed; // Default icon for custom meal types
    }
  }, []);

  // Get display name for meal type
  const getMealTypeLabel = useCallback(
    (name: string): string => {
      const lowerName = name.toLowerCase();
      switch (lowerName) {
        case 'breakfast':
          return t('common.breakfast', 'Breakfast');
        case 'lunch':
          return t('common.lunch', 'Lunch');
        case 'dinner':
          return t('common.dinner', 'Dinner');
        case 'snacks':
          return t('common.snacks', 'Snacks');
        default:
          return name; // Custom meal types use their own name
      }
    },
    [t]
  );

  // Generate meal type items from API
  const mealTypeItems: AddCompItem[] = useMemo(() => {
    if (!mealTypes) return [];

    return mealTypes
      .filter((mt) => mt.show_in_quick_log !== false)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((mt) => ({
        value: mt.name.toLowerCase(),
        label: getMealTypeLabel(mt.name),
        icon: getMealTypeIcon(mt.name),
      }));
  }, [mealTypes, getMealTypeLabel, getMealTypeIcon]);

  const availableTabs = useMemo(() => {
    debug(loggingLevel, 'MainLayout: Calculating available tabs (desktop).', {
      isActingOnBehalf,
      hasPermission,
      hasWritePermission,
    });
    const tabs: NavEntry[] = [];
    if (!isActingOnBehalf) {
      tabs.push(
        {
          value: '/',
          label: t('nav.overview', 'Overview'),
          icon: LayoutGrid,
        },
        ...moduleTabs.map((tab) => ({
          value: tab.path,
          label: tab.label,
          icon: tab.icon,
        })),
        { value: '/settings', label: t('nav.settings'), icon: SettingsIcon }
      );
    } else {
      if (hasWritePermission('diary')) {
        tabs.push({
          value: '/',
          label: t('nav.overview', 'Overview'),
          icon: LayoutGrid,
        });
      }
      if (hasWritePermission('checkin')) {
        tabs.push({
          value: '/checkin',
          label: t('nav.checkin'),
          icon: Activity,
        });
      }
      if (hasPermission('reports')) {
        tabs.push({
          value: '/reports',
          label: t('nav.reports'),
          icon: BarChart3,
        });
      }
      if (hasWritePermission('can_manage_medications')) {
        tabs.push({
          value: '/medications',
          label: t('nav.medications', 'Medications'),
          icon: Pill,
        });
      }
      // Owners and check-in delegates reach symptoms from the Check-in page; a
      // delegate who may track symptoms but not check-ins gets their own entry.
      if (
        hasWritePermission('can_manage_symptoms') &&
        !hasWritePermission('checkin')
      ) {
        tabs.push({
          value: '/symptoms',
          label: t('nav.symptoms', 'Symptoms'),
          icon: HeartPulse,
        });
      }
    }
    if (user?.role === 'admin' && !isActingOnBehalf) {
      tabs.push({ value: '/admin', label: t('nav.admin'), icon: Shield });
    }
    return tabs;
  }, [
    isActingOnBehalf,
    hasPermission,
    hasWritePermission,
    loggingLevel,
    user?.role,
    t,
    moduleTabs,
  ]);

  const sidebarSections: NavSection[] = useMemo(() => {
    if (isActingOnBehalf) {
      if (availableTabs.length === 0) return [];
      return [
        {
          id: 'shared',
          label: t('nav.sharedProfile', '{{name}} (Shared)', {
            name: activeUserName,
          }),
          items: availableTabs,
        },
      ];
    }

    return WEB_TAB_GROUPS.map((group): NavSection => {
      const items: NavEntry[] = [];
      if (group === 'daily') {
        items.push({
          value: '/',
          label: t('nav.overview', 'Overview'),
          icon: LayoutGrid,
        });
      }
      items.push(
        ...moduleTabs
          .filter((tab) => tab.group === group)
          .map((tab) => ({
            value: tab.path,
            label: tab.label,
            icon: tab.icon,
          }))
      );
      return {
        id: group,
        label: webTabGroupLabel(t, group),
        items,
      };
    }).filter((section) => section.items.length > 0);
  }, [isActingOnBehalf, availableTabs, activeUserName, moduleTabs, t]);

  const sidebarFooterItems: NavEntry[] = useMemo(() => {
    if (isActingOnBehalf) return [];
    const items: NavEntry[] = [
      { value: '/settings', label: t('nav.settings'), icon: SettingsIcon },
    ];
    if (user?.role === 'admin') {
      items.push({ value: '/admin', label: t('nav.admin'), icon: Shield });
    }
    return items;
  }, [isActingOnBehalf, user?.role, t]);

  const handleMealTypeSelect = useCallback(
    (mealType: string) => {
      info(
        loggingLevel,
        `MainLayout: Meal type ${mealType} selected, navigating to diary.`
      );
      debug(
        loggingLevel,
        `[MainLayout] Navigating to diary with meal type: ${mealType}`
      );
      setIsMealTypeSelectOpen(false);
      navigate('/', { state: { openFoodSearchForMeal: mealType } });
    },
    [loggingLevel, navigate]
  );

  const location = useLocation();
  const isMobileDrawerOpen = drawerOpenedAtPath === location.pathname;

  // Whether the current route is reachable for the active profile. When acting
  // on behalf, a delegate only has a subset of tabs; landing on a disallowed
  // route (e.g. staying on Diary after switching to a checkin-only profile)
  // would otherwise mount that page and fire requests that 403.
  const isCurrentPathAllowed = useMemo(() => {
    if (!isActingOnBehalf || availableTabs.length === 0) {
      return true;
    }
    const currentPath = location.pathname;
    // Journal is always owner-only: let its page show the owner-only notice
    // instead of redirecting away while acting on behalf.
    if (currentPath === '/journal' || currentPath.startsWith('/journal/')) {
      return true;
    }
    // Match exactly or as prefix (e.g. /medications/log should match /medications)
    return availableTabs.some((tab) => {
      if (tab.value === '/') {
        return (
          currentPath === '/' ||
          currentPath === '/workout-playback' ||
          currentPath.startsWith('/workout-playback/')
        );
      }
      return (
        currentPath === tab.value || currentPath.startsWith(tab.value + '/')
      );
    });
  }, [isActingOnBehalf, availableTabs, location.pathname]);

  useEffect(() => {
    if (!isCurrentPathAllowed) {
      const fallbackTab = availableTabs[0]?.value;
      if (fallbackTab) {
        debug(
          loggingLevel,
          `MainLayout: Redirecting from unauthorized path ${location.pathname} to ${fallbackTab}`
        );
        navigate(fallbackTab, { replace: true });
      }
    }
  }, [
    isCurrentPathAllowed,
    availableTabs,
    location.pathname,
    navigate,
    loggingLevel,
  ]);

  const selectedDate = new URLSearchParams(location.search).get('date');
  const selectedDateRelation = selectedDate
    ? getDateRelationToToday(selectedDate)
    : 'today';

  const checkPathActive = useCallback(
    (path: string) => isTabActive(location.pathname, path),
    [location.pathname]
  );

  const handleNavigatePath = useCallback(
    (path: string) => {
      navigate(path);
    },
    [navigate]
  );

  const mobilePrimaryTabs: NavEntry[] = useMemo(() => {
    const priorityPaths = [
      '/',
      '/foods',
      '/reports',
      '/checkin',
      '/exercises',
      '/medications',
      '/journal',
    ];
    const byPath = new Map(availableTabs.map((tab) => [tab.value, tab]));
    const picked: NavEntry[] = [];
    for (const path of priorityPaths) {
      const tab = byPath.get(path);
      if (tab && picked.length < 3) picked.push(tab);
    }
    for (const tab of availableTabs) {
      if (
        picked.length < 3 &&
        tab.value !== '/settings' &&
        tab.value !== '/admin' &&
        !picked.some((p) => p.value === tab.value)
      ) {
        picked.push(tab);
      }
    }
    return picked;
  }, [availableTabs]);

  const mobileQuickLogActions: MobileQuickLogAction[] = useMemo(() => {
    const actions: MobileQuickLogAction[] = [];
    if (!isActingOnBehalf || hasWritePermission('diary')) {
      actions.push(
        {
          id: 'food',
          label: t('nav.foodLog', 'Food Log'),
          icon: Salad,
          toneClass: 'bg-primary/15 text-primary',
          onSelect: () => setIsMealTypeSelectOpen(true),
        },
        {
          id: 'water',
          label: t('diary.waterIntake', 'Water Intake'),
          icon: Droplet,
          toneClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
          onSelect: () =>
            navigate('/', { state: { openOverviewDialog: 'water' } }),
        },
        {
          id: 'exercise',
          label: t('diary.exercise', 'Exercise'),
          icon: Dumbbell,
          toneClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
          onSelect: () =>
            navigate('/', { state: { openOverviewDialog: 'exercise' } }),
        }
      );
    }
    if (!isActingOnBehalf || hasWritePermission('checkin')) {
      actions.push({
        id: 'checkin',
        label: t('nav.checkin', 'Check-In'),
        icon: Activity,
        toneClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
        onSelect: () => navigate('/checkin'),
      });
    }
    if (
      (!isActingOnBehalf || hasWritePermission('can_manage_medications')) &&
      isFeatureOn('medications')
    ) {
      actions.push({
        id: 'medications',
        label: t('nav.medications', 'Medications'),
        icon: Pill,
        toneClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
        onSelect: () => navigate('/medications'),
      });
    }
    return actions;
  }, [isActingOnBehalf, hasWritePermission, isFeatureOn, navigate, t]);

  const sharedOverlays = (
    <>
      <MobileFloatingDock
        style={mobileNavStyle}
        primaryTabs={mobilePrimaryTabs}
        isActive={checkPathActive}
        onNavigate={handleNavigatePath}
        onOpenMenu={() => setDrawerOpenedAtPath(location.pathname)}
        isMenuOpen={isMobileDrawerOpen}
        quickLogActions={mobileQuickLogActions}
        floatingSparky={
          showMobileFloatingSparky
            ? {
                onPress: handleOpenSparkyChat,
                unreadCount: sparkyUnreadCount,
              }
            : null
        }
        activePathname={location.pathname}
        selectedDateRelation={selectedDateRelation}
      />

      <MobileNavDrawer
        open={isMobileDrawerOpen}
        onClose={() => setDrawerOpenedAtPath(null)}
        variant={isTopDrawerMobile ? 'drawer' : 'sheet'}
        sections={sidebarSections}
        footerItems={sidebarFooterItems}
        streak={appearance.streakBadge === 'all' ? streakCard : null}
        onAskSparky={sparkyAvailable ? handleOpenSparkyChat : undefined}
        sparkyUnreadCount={sparkyUnreadCount}
        isActive={checkPathActive}
        onNavigate={handleNavigatePath}
        appVersion={appVersion?.version}
        onShowAboutDialog={onShowAboutDialog}
        onShowNewReleaseDialog={onShowNewReleaseDialog}
        showSponsorButton={SHOW_SPONSOR_BUTTON}
      />

      <AddComp
        isVisible={isMealTypeSelectOpen}
        onClose={() => setIsMealTypeSelectOpen(false)}
        items={mealTypeItems}
        onNavigate={handleMealTypeSelect}
        title={t('foodDiary.selectMealType', 'Select Meal Type')}
      />
    </>
  );

  if (useSidebarShell) {
    return (
      <div className="flex min-h-screen">
        <SidebarNav
          sections={sidebarSections}
          footerItems={sidebarFooterItems}
          streak={appearance.streakBadge !== 'off' ? streakCard : null}
          collapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebarCollapse}
          isActive={checkPathActive}
          onNavigate={handleNavigatePath}
          selectedDateRelation={selectedDateRelation}
          appVersion={appVersion?.version}
          onShowAboutDialog={onShowAboutDialog}
          onShowNewReleaseDialog={onShowNewReleaseDialog}
          showSponsorButton={SHOW_SPONSOR_BUTTON}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header
            className={cn(
              'sticky top-0 z-20 flex h-12 sm:h-14 shrink-0 items-center justify-between gap-2 border-b bg-background/85 px-2.5 backdrop-blur-md transition-colors sm:px-5',
              selectedDateRelation === 'today' && 'border-border',
              selectedDateRelation === 'past' &&
                'border-date-past/50 bg-date-past/[0.06]',
              selectedDateRelation === 'future' &&
                'border-date-future/50 bg-date-future/[0.06]'
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              {isTopDrawerMobile && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 shrink-0 md:hidden"
                  onClick={() => setDrawerOpenedAtPath(location.pathname)}
                  aria-label={t('nav.allSections', 'All sections')}
                >
                  <Menu className="h-5 w-5" />
                </Button>
              )}
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex items-center gap-2 md:hidden"
                aria-label={t('nav.overview', 'Overview')}
              >
                <img
                  src="/images/SparkyFitness.webp"
                  alt={t('mainLayout.sparkyFitnessLogo', 'SparkyFitness Logo')}
                  width={24}
                  height={30}
                  className="h-7 w-6 shrink-0 object-contain"
                />
                <span className="hidden min-[390px]:inline text-sm font-bold tracking-tight text-foreground">
                  SparkyFitness
                </span>
              </button>
              {isActingOnBehalf && (
                <span className="hidden sm:inline-flex max-w-[200px] items-center truncate rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  {t('layout.actingOnBehalf', 'Viewing {{name}}', {
                    name: activeUserName,
                  })}
                </span>
              )}
              {selectedDateRelation !== 'today' && (
                <span
                  className={cn(
                    'hidden sm:inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
                    selectedDateRelation === 'past' &&
                      'border-date-past/40 bg-date-past/10 text-date-past',
                    selectedDateRelation === 'future' &&
                      'border-date-future/40 bg-date-future/10 text-date-future'
                  )}
                >
                  {selectedDateRelation === 'past'
                    ? t('layout.viewingPastDay', 'Viewing past day')
                    : t('layout.planningFutureDay', 'Planning future day')}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {mobileQuickLogActions.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      aria-label={t('nav.quickLog', 'Quick Log')}
                      className={cn(
                        'h-9 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-primary via-primary to-primary/80 px-4 text-xs sm:text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:opacity-95 hover:shadow',
                        isTopDrawerMobile
                          ? 'inline-flex'
                          : 'hidden md:inline-flex'
                      )}
                    >
                      <Plus className="h-4 w-4 stroke-[2.25]" />
                      <span>{t('nav.logShort', 'Log')}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {(!isActingOnBehalf || hasWritePermission('diary')) && (
                      <>
                        <DropdownMenuItem
                          onClick={() => setIsMealTypeSelectOpen(true)}
                        >
                          <Salad className="mr-2 h-4 w-4" />
                          {t('nav.foodLog', 'Food Log')}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            navigate('/', {
                              state: { openOverviewDialog: 'water' },
                            })
                          }
                        >
                          <Droplet className="mr-2 h-4 w-4" />
                          {t('diary.waterIntake', 'Water Intake')}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() =>
                            navigate('/', {
                              state: { openOverviewDialog: 'exercise' },
                            })
                          }
                        >
                          <Dumbbell className="mr-2 h-4 w-4" />
                          {t('diary.exercise', 'Exercise')}
                        </DropdownMenuItem>
                      </>
                    )}
                    {(!isActingOnBehalf || hasWritePermission('checkin')) && (
                      <DropdownMenuItem onClick={() => navigate('/checkin')}>
                        <Activity className="mr-2 h-4 w-4" />
                        {t('nav.checkin', 'Check-In')}
                      </DropdownMenuItem>
                    )}
                    {(!isActingOnBehalf ||
                      hasWritePermission('can_manage_medications')) &&
                      isFeatureOn('medications') && (
                        <DropdownMenuItem
                          onClick={() => navigate('/medications')}
                        >
                          <Pill className="mr-2 h-4 w-4" />
                          {t('nav.medications', 'Medications')}
                        </DropdownMenuItem>
                      )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              <ProfileSwitcher />
              {onStartOnboarding && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onStartOnboarding}
                  className="flex items-center gap-2"
                  title={t('onboarding.completeSetup', 'Complete your setup')}
                >
                  <span className="hidden sm:inline">
                    {t('onboarding.completeSetup', 'Complete Setup')}
                  </span>
                  <span className="sm:hidden">
                    {t('onboarding.setupShort', 'Setup')}
                  </span>
                </Button>
              )}
              <GlobalNotificationIcon />
              <GlobalSyncButton />
              <ThemeToggle />
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                className="flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {t('auth.signOut', 'Sign Out')}
                </span>
              </Button>
            </div>
          </header>

          <main
            className={cn(
              'mx-auto w-full max-w-[1440px] flex-1 px-2.5 py-4 sm:px-6 sm:py-6 md:pb-8',
              isTopDrawerMobile ? 'pb-20' : 'pb-32'
            )}
          >
            <AccountNoticeBanner showRequests={!isActingOnBehalf} />
            {/* Don't mount a disallowed page while the redirect effect runs, or it
                fires requests the active profile isn't permitted to make. */}
            {isCurrentPathAllowed ? <Outlet /> : null}
            <AchievementNews />
          </main>

          <SparkyChat />
        </div>

        {sharedOverlays}
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">
        <div
          className={cn(
            'flex justify-between items-center mb-6 rounded-xl transition-colors',
            isTopDrawerMobile &&
              selectedDateRelation === 'past' &&
              'border border-date-past/50 bg-date-past/[0.06] px-2.5 py-2 md:border-transparent md:bg-transparent md:p-0',
            isTopDrawerMobile &&
              selectedDateRelation === 'future' &&
              'border border-date-future/50 bg-date-future/[0.06] px-2.5 py-2 md:border-transparent md:bg-transparent md:p-0'
          )}
        >
          <div className="flex items-center gap-1">
            {isTopDrawerMobile && (
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 md:hidden"
                onClick={() => setDrawerOpenedAtPath(location.pathname)}
                aria-label={t('nav.allSections', 'All sections')}
              >
                <Menu className="h-5 w-5" />
              </Button>
            )}
            <img
              src="/images/SparkyFitness.webp"
              alt={t('mainLayout.sparkyFitnessLogo', 'SparkyFitness Logo')}
              width={54}
              height={72}
            />
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">
              SparkyFitness
            </h1>
            {!isMobile && (
              <>
                <GitHubStarCounter owner="CodeWithCJ" repo="SparkyFitness" />
                {SHOW_SPONSOR_BUTTON && (
                  <GitHubSponsorButton owner="CodeWithCJ" />
                )}
                <HeaderLinkPill
                  href="https://codewithcj.github.io/SparkyFitness/"
                  label={t('layout.docs', 'Docs')}
                  icon={BookOpen}
                />
                <HeaderLinkPill
                  href="https://weblate.sparkyfitness.com/engage/sparkyfitness/"
                  label={t('layout.translate', 'Translate')}
                  icon={Languages}
                />
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isTopDrawerMobile && mobileQuickLogActions.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="sm"
                    aria-label={t('nav.quickLog', 'Quick Log')}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-sm md:hidden"
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[2.25]" />
                    <span>{t('nav.logShort', 'Log')}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {mobileQuickLogActions.map((action) => {
                    const ActionIcon = action.icon;
                    return (
                      <DropdownMenuItem
                        key={action.id}
                        onClick={action.onSelect}
                      >
                        <ActionIcon className="mr-2 h-4 w-4" />
                        {action.label}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <ProfileSwitcher />
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {t('layout.welcome', 'Welcome {{activeUserName}}', {
                activeUserName,
              })}
            </span>
            {onStartOnboarding && (
              <Button
                variant="outline"
                size="sm"
                onClick={onStartOnboarding}
                className="flex items-center gap-2"
                title={t('onboarding.completeSetup', 'Complete your setup')}
              >
                <span className="hidden sm:inline">
                  {t('onboarding.completeSetup', 'Complete Setup')}
                </span>
                <span className="sm:hidden">
                  {t('onboarding.setupShort', 'Setup')}
                </span>
              </Button>
            )}
            <GlobalNotificationIcon />
            <GlobalSyncButton />
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              className="flex items-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">
                {t('auth.signOut', 'Sign Out')}
              </span>
            </Button>
          </div>
        </div>
        <nav
          className={cn(
            // One row while the tabs fit, wrapping only when they do not; a
            // fixed column count left a second row half empty.
            'relative hidden md:flex md:flex-wrap w-full gap-1 mb-6 bg-muted/60 p-1 rounded-lg border transition-colors overflow-hidden',
            selectedDateRelation === 'today' && 'border-transparent',
            selectedDateRelation === 'past' && 'border-date-past/40',
            selectedDateRelation === 'future' && 'border-date-future/40'
          )}
        >
          {selectedDateRelation !== 'today' && (
            <div
              className={cn(
                'absolute inset-0 pointer-events-none z-10',
                selectedDateRelation === 'past' && 'bg-date-past/10',
                selectedDateRelation === 'future' && 'bg-date-future/10'
              )}
            />
          )}
          {availableTabs.map(({ value, label, icon: Icon }) => (
            <Button
              key={value}
              variant="ghost"
              className={`relative flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-1.5 hover:bg-background/50 transition-all ${
                isTabActive(location.pathname, value)
                  ? 'bg-background shadow-sm text-foreground'
                  : 'text-muted-foreground'
              }`}
              onClick={() => navigate(value)}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Button>
          ))}
        </nav>

        <AccountNoticeBanner showRequests={!isActingOnBehalf} />

        <div className="pb-4 md:pb-0">
          {/* Don't mount a disallowed page while the redirect effect runs, or it
              fires requests the active profile isn't permitted to make. */}
          {isCurrentPathAllowed ? <Outlet /> : null}
          <AchievementNews />
        </div>

        <SparkyChat />
      </div>

      {sharedOverlays}

      <footer
        className={cn(
          'text-center text-muted-foreground text-sm py-4 md:pb-4',
          isTopDrawerMobile ? 'pb-20' : 'pb-32'
        )}
      >
        {isMobile ? (
          <div className="flex flex-col items-center gap-2 mb-2">
            <div className="flex flex-wrap justify-center gap-2">
              <GitHubStarCounter owner="CodeWithCJ" repo="SparkyFitness" />
              {SHOW_SPONSOR_BUTTON && (
                <GitHubSponsorButton owner="CodeWithCJ" />
              )}
              <HeaderLinkPill
                href="https://codewithcj.github.io/SparkyFitness/"
                label={t('layout.docs', 'Docs')}
                icon={BookOpen}
              />
              <HeaderLinkPill
                href="https://weblate.sparkyfitness.com/engage/sparkyfitness/"
                label={t('layout.translate', 'Translate')}
                icon={Languages}
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="cursor-pointer underline bg-transparent border-0 p-0 text-inherit font-normal text-sm"
                onClick={onShowAboutDialog}
              >
                {t('nav.sparkyFitnessV', 'SparkyFitness v{{version}}', {
                  version: appVersion?.version ?? '',
                })}
              </button>
              <span>•</span>
              <button
                type="button"
                className="cursor-pointer underline hover:text-foreground bg-transparent border-0 p-0 text-inherit font-normal text-sm"
                onClick={onShowNewReleaseDialog}
              >
                {t('release.whatsNew', "What's New")}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-center items-center gap-4">
            <button
              type="button"
              className="cursor-pointer underline bg-transparent border-0 p-0 text-inherit font-normal text-sm"
              onClick={onShowAboutDialog}
            >
              {t('nav.sparkyFitnessV', 'SparkyFitness v{{version}}', {
                version: appVersion?.version ?? '',
              })}
            </button>
            <span>•</span>
            <button
              type="button"
              className="cursor-pointer underline hover:text-foreground bg-transparent border-0 p-0 text-inherit font-normal text-sm"
              onClick={onShowNewReleaseDialog}
            >
              {t('release.whatsNew', "What's New")}
            </button>
          </div>
        )}
      </footer>
    </div>
  );
};

export default MainLayout;
