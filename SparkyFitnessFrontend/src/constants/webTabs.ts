import type { TFunction } from 'i18next';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Award,
  BarChart3,
  CalendarHeart,
  Dumbbell,
  FlaskConical,
  NotebookPen,
  Pill,
  Syringe,
  Target,
  Trophy,
  Utensils,
  UsersRound,
  Bandage,
} from 'lucide-react';
import {
  WEB_HIDEABLE_TAB_IDS,
  filterByFeature,
  type ChoiceFeatureKey,
  type FeatureKey,
  type SharedCycleSettings,
  type WebHideableTabId,
} from '@workspace/shared';

/**
 * The owner's module tabs between Diary and Settings, in bar order. Each one
 * the person can hide (Settings > Tabs) is a WEB_HIDEABLE_TAB_IDS id. A tab
 * that belongs to an optional feature names it in `feature` and shows only
 * while that feature is on (Settings > Features). `inPlusMenu` says whether
 * the narrow-screen + menu lists it (Reports is in the bottom bar instead).
 */
type WebTabGroup = 'daily' | 'library' | 'health' | 'progress';

export const WEB_TAB_GROUPS: readonly WebTabGroup[] = [
  'daily',
  'library',
  'health',
  'progress',
];

export function webTabGroupLabel(t: TFunction, group: WebTabGroup): string {
  switch (group) {
    case 'daily':
      return t('nav.groups.daily', 'Daily');
    case 'library':
      return t('nav.groups.library', 'Library');
    case 'health':
      return t('nav.groups.health', 'Health');
    case 'progress':
      return t('nav.groups.progress', 'Progress');
  }
}

interface ModuleTabDefinition {
  id: WebHideableTabId | 'cycle';
  path: string;
  group: WebTabGroup;
  inPlusMenu: boolean;
  feature?: FeatureKey;
}

const MODULE_TABS: readonly ModuleTabDefinition[] = [
  { id: 'journal', path: '/journal', group: 'daily', inPlusMenu: true },
  { id: 'checkin', path: '/checkin', group: 'daily', inPlusMenu: true },
  {
    id: 'cycle',
    path: '/cycle',
    group: 'health',
    inPlusMenu: true,
    feature: 'cycle',
  },
  {
    id: 'medications',
    path: '/medications',
    group: 'health',
    inPlusMenu: true,
    feature: 'medications',
  },
  {
    id: 'labs',
    path: '/labs',
    group: 'health',
    inPlusMenu: true,
    feature: 'labResults',
  },
  {
    id: 'immunizations',
    path: '/immunizations',
    group: 'health',
    inPlusMenu: true,
    feature: 'immunizations',
  },
  {
    id: 'injuries',
    path: '/injuries',
    group: 'health',
    inPlusMenu: true,
    feature: 'injuries',
  },
  { id: 'reports', path: '/reports', group: 'progress', inPlusMenu: false },
  { id: 'foods', path: '/foods', group: 'library', inPlusMenu: true },
  { id: 'exercises', path: '/exercises', group: 'library', inPlusMenu: true },
  { id: 'goals', path: '/goals', group: 'library', inPlusMenu: true },
  {
    id: 'challenges',
    path: '/challenges',
    group: 'progress',
    inPlusMenu: true,
  },
  {
    id: 'achievements',
    path: '/achievements',
    group: 'progress',
    inPlusMenu: true,
    feature: 'achievements',
  },
  {
    id: 'social',
    path: '/social',
    group: 'progress',
    inPlusMenu: true,
    feature: 'social',
  },
];

const TAB_ICONS: Record<WebHideableTabId, LucideIcon> = {
  journal: NotebookPen,
  checkin: Activity,
  medications: Pill,
  labs: FlaskConical,
  immunizations: Syringe,
  injuries: Bandage,
  reports: BarChart3,
  foods: Utensils,
  exercises: Dumbbell,
  goals: Target,
  challenges: Trophy,
  achievements: Award,
  social: UsersRound,
};

type CycleTabSettings = Pick<SharedCycleSettings, 'mode' | 'discreet_mode'>;

export function webTabLabel(t: TFunction, id: WebHideableTabId): string {
  switch (id) {
    case 'journal':
      return t('nav.journal', 'Journal');
    case 'checkin':
      return t('nav.checkin', 'Check-In');
    case 'medications':
      return t('nav.medications', 'Medications');
    case 'labs':
      return t('nav.labs', 'Lab results');
    case 'immunizations':
      return t('nav.immunizations', 'Immunizations');
    case 'injuries':
      return t('injuries.title', 'Injuries');
    case 'reports':
      return t('nav.reports', 'Reports');
    case 'foods':
      return t('nav.foods', 'Foods');
    case 'exercises':
      return t('exercise.title', 'Exercises');
    case 'goals':
      return t('nav.goals', 'Goals');
    case 'challenges':
      return t('nav.challenges', 'Challenges');
    case 'achievements':
      return t('nav.achievements', 'Achievements');
    case 'social':
      return t('nav.social', 'Social');
  }
}

export function webTabIcon(id: WebHideableTabId): LucideIcon {
  return TAB_ICONS[id];
}

/** A feature switched per platform, named like its tab where it has one. */
export function choiceFeatureLabel(
  t: TFunction,
  feature: ChoiceFeatureKey
): string {
  switch (feature) {
    case 'medications':
      return webTabLabel(t, 'medications');
    case 'labResults':
      return webTabLabel(t, 'labs');
    case 'immunizations':
      return webTabLabel(t, 'immunizations');
    case 'injuries':
      return webTabLabel(t, 'injuries');
    case 'bloodPressure':
      return t('checkIn.tabs.bloodPressure', 'Blood pressure');
    case 'oralCare':
      // No tab of its own: it lives on Check-In and Reports.
      return t('oralCare.title', 'Oral care');
    case 'bowelTracking':
      // No module tab: named like its Check-In tab.
      return t('checkIn.tabs.bowel', 'Bowel');
    case 'fasting':
      // Its Check-In tab is shared with mood, so it is named like its report.
      return t('reports.fasting.insightsTab', 'Fasting');
    case 'symptoms':
      // No module tab: named like its Check-In tab and its Reports pill.
      return t('checkIn.tabs.symptoms', 'Symptoms');
    case 'mindfulness':
      // No module tab: named like its Check-In tab, its only place.
      return t('checkIn.tabs.mindfulness', 'Mindfulness');
    case 'aiCoaches':
      return t('coaches.settings.title', 'Coaches');
    case 'recipeBook':
      return t('settings.features.recipeBook.label', 'Recipe book');
    case 'recipesTab':
      return t('settings.features.recipesTab.label', 'Recipes tab');
    case 'nutriScore':
      return t('settings.features.nutriScore.title', 'Nutri-Score');
    case 'routines':
      return t('routines.title', 'Routines');
    case 'social':
      return webTabLabel(t, 'social');
    case 'achievements':
      return webTabLabel(t, 'achievements');
    case 'repCounting':
      return t('settings.features.repCounting.title', 'Rep counting');
    case 'seasonal':
      return t('settings.features.seasonal.title', 'Seasonal effects');
  }
}

/** The optional feature a tab belongs to, if any (Settings > Features). */
export function webTabFeature(id: WebHideableTabId): FeatureKey | undefined {
  return MODULE_TABS.find((tab) => tab.id === id)?.feature;
}

/** Discreet mode names cycle Wellness, so a shared screen never says Cycle. */
export function cycleTabLabel(
  t: TFunction,
  settings: CycleTabSettings | null | undefined
): string {
  if (settings?.discreet_mode) return t('nav.wellness', 'Wellness');
  if (settings?.mode === 'pregnant') return t('nav.pregnancy', 'Pregnancy');
  return t('nav.cycle', 'Cycle');
}

export function cycleTabIcon(
  settings: CycleTabSettings | null | undefined
): LucideIcon {
  return settings?.discreet_mode ? Activity : CalendarHeart;
}

export interface VisibleModuleTab {
  id: WebHideableTabId | 'cycle';
  path: string;
  group: WebTabGroup;
  label: string;
  icon: LucideIcon;
  inPlusMenu: boolean;
}

/**
 * The module tabs to show the owner: those whose feature is on, challenges
 * and achievements while their admin switches are on, less the ones they hid. Cycle's label and
 * icon follow its settings (discreet mode).
 */
export function visibleModuleTabs(
  t: TFunction,
  hidden: ReadonlySet<WebHideableTabId>,
  isFeatureOn: (key: FeatureKey) => boolean,
  cycleSettings: CycleTabSettings | null | undefined,
  challengesAvailable = false,
  socialAvailable = false,
  achievementsAvailable = false
): VisibleModuleTab[] {
  return filterByFeature(MODULE_TABS, isFeatureOn).flatMap(
    (tab): VisibleModuleTab[] => {
      if (tab.id === 'challenges' && !challengesAvailable) return [];
      if (tab.id === 'social' && !socialAvailable) return [];
      if (tab.id === 'achievements' && !achievementsAvailable) return [];
      if (tab.id === 'cycle') {
        return [
          {
            ...tab,
            label: cycleTabLabel(t, cycleSettings),
            icon: cycleTabIcon(cycleSettings),
          },
        ];
      }
      if (hidden.has(tab.id)) return [];
      return [
        { ...tab, label: webTabLabel(t, tab.id), icon: webTabIcon(tab.id) },
      ];
    }
  );
}

/**
 * Known tab ids from a stored `hidden` list, in bar order. Anything else (a
 * newer client's id, a malformed value) is ignored, so every tab shows.
 */
export function knownHiddenWebTabs(value: unknown): WebHideableTabId[] {
  if (!Array.isArray(value)) return [];
  return WEB_HIDEABLE_TAB_IDS.filter((id) => value.includes(id));
}

/** The stored list after showing or hiding one tab, in bar order. */
export function withWebTabHidden(
  current: readonly WebHideableTabId[],
  tab: WebHideableTabId,
  hide: boolean
): WebHideableTabId[] {
  return WEB_HIDEABLE_TAB_IDS.filter((id) =>
    id === tab ? hide : current.includes(id)
  );
}
