import type React from 'react';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Flame,
  Heart,
  Info,
  Languages,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Star,
  type LucideIcon,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export interface NavEntry {
  value: string;
  label: string;
  icon: LucideIcon;
}

export interface NavSection {
  id: string;
  label: string;
  items: NavEntry[];
}

export interface SidebarStreakInfo {
  current: number;
  longest: number;
  sinceLabel: string | null;
  targetPath: string;
}

interface SidebarNavProps {
  sections: NavSection[];
  footerItems: NavEntry[];
  streak?: SidebarStreakInfo | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  isActive: (path: string) => boolean;
  onNavigate: (path: string) => void;
  selectedDateRelation: string;
  appVersion?: string;
  onShowAboutDialog: () => void;
  onShowNewReleaseDialog: () => void;
  showSponsorButton?: boolean;
}

const SidebarNavButton: React.FC<{
  item: NavEntry;
  active: boolean;
  collapsed: boolean;
  onClick: () => void;
}> = ({ item, active, collapsed, onClick }) => {
  const Icon = item.icon;
  const button = (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-all duration-150 motion-reduce:transition-none',
        collapsed && 'mx-auto h-10 w-11 justify-center px-0',
        active
          ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm font-semibold'
          : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        !active &&
          !collapsed &&
          'hover:translate-x-0.5 motion-reduce:hover:translate-x-0',
        !active && collapsed && 'hover:scale-105 motion-reduce:hover:scale-100'
      )}
    >
      <Icon
        className={cn(
          'h-[18px] w-[18px] shrink-0 transition-transform duration-150 motion-reduce:transition-none',
          !active &&
            'group-hover:scale-110 group-hover:-rotate-6 motion-reduce:group-hover:scale-100 motion-reduce:group-hover:rotate-0'
        )}
      />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </button>
  );

  if (!collapsed) return button;

  return (
    <Tooltip delayDuration={150}>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>
        {item.label}
      </TooltipContent>
    </Tooltip>
  );
};

export const SidebarNav: React.FC<SidebarNavProps> = ({
  sections,
  footerItems,
  streak,
  collapsed,
  onToggleCollapse,
  isActive,
  onNavigate,
  selectedDateRelation,
  appVersion,
  onShowAboutDialog,
  onShowNewReleaseDialog,
  showSponsorButton = true,
}) => {
  const { t } = useTranslation();

  return (
    <aside
      aria-label={t('nav.primaryNavigation', 'Primary navigation')}
      className={cn(
        'sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r bg-sidebar/95 backdrop-blur-md transition-[width,border-color] duration-200 md:flex',
        collapsed ? 'w-[68px]' : 'w-[248px]',
        selectedDateRelation === 'today' && 'border-sidebar-border',
        selectedDateRelation === 'past' && 'border-date-past/50',
        selectedDateRelation === 'future' && 'border-date-future/50'
      )}
    >
      {/* Brand header */}
      <div
        className={cn(
          'flex h-[58px] shrink-0 items-center border-b border-sidebar-border',
          collapsed ? 'justify-center px-2' : 'justify-between gap-2 px-3.5'
        )}
      >
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring rounded-lg"
          title="SparkyFitness"
        >
          <img
            src="/images/SparkyFitness.webp"
            alt={t('mainLayout.sparkyFitnessLogo', 'SparkyFitness Logo')}
            width={30}
            height={36}
            className="h-9 w-[30px] shrink-0 object-contain"
          />
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-base font-bold leading-tight tracking-tight text-foreground">
                SparkyFitness
              </span>
              <span className="block truncate text-[10px] font-bold uppercase tracking-[0.13em] text-muted-foreground">
                {t('nav.brandSubtitle', 'Health & Diary')}
              </span>
            </span>
          )}
        </button>

        {!collapsed && (
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={t('nav.collapseSidebar', 'Collapse sidebar')}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {t('nav.collapseSidebar', 'Collapse sidebar')}
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {/* Scrollable grouped routes */}
      <nav
        aria-label={t('nav.sections', 'Sections')}
        className={cn(
          'sidebar-scroll flex-1 overflow-y-auto overflow-x-hidden py-3',
          collapsed ? 'space-y-2.5 px-2' : 'space-y-4 px-2.5'
        )}
      >
        {sections.map((section, idx) => (
          <div
            key={section.id}
            className={cn(
              collapsed &&
                idx < sections.length - 1 &&
                'border-b border-sidebar-border pb-2.5'
            )}
          >
            {!collapsed && (
              <p className="mb-1 px-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {section.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => (
                <li key={item.value}>
                  <SidebarNavButton
                    item={item}
                    active={isActive(item.value)}
                    collapsed={collapsed}
                    onClick={() => onNavigate(item.value)}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Pinned footer (Logging Streak, Settings, Admin, Collapse/Expand, Community & Version) */}
      <div
        className={cn(
          'shrink-0 border-t border-sidebar-border bg-sidebar/95 py-2.5',
          collapsed
            ? 'flex flex-col items-center gap-1 px-2'
            : 'space-y-1 px-2.5'
        )}
      >
        {streak &&
          (collapsed ? (
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => onNavigate(streak.targetPath)}
                  aria-label={t('nav.currentStreakLabel', 'Current streak')}
                  className="mb-1 flex h-11 w-11 flex-col items-center justify-center rounded-xl bg-foreground text-background shadow-xs transition-transform hover:scale-105 dark:border dark:border-primary/35 dark:bg-primary/18 dark:text-primary"
                >
                  <Flame className="h-3.5 w-3.5 text-amber-400 dark:text-primary" />
                  <span className="mt-0.5 text-[10px] font-bold leading-none tabular-nums">
                    {streak.current}
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={10}>
                <p className="font-semibold">
                  {t('nav.currentStreakLabel', 'Current streak')}:{' '}
                  {t('nav.streakDays', '{{count}} days', {
                    count: streak.current,
                  })}
                </p>
                {streak.current > 0 && streak.sinceLabel && (
                  <p className="text-xs text-muted-foreground">
                    {t(
                      'nav.streakSince',
                      'Logged something every day since {{date}}.',
                      { date: streak.sinceLabel }
                    )}
                  </p>
                )}
              </TooltipContent>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate(streak.targetPath)}
              className="mb-2 block w-full rounded-2xl bg-foreground px-3.5 py-3 text-left text-background shadow-sm transition-all hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring dark:border dark:border-primary/30 dark:bg-card dark:bg-gradient-to-br dark:from-primary/18 dark:via-card dark:to-card dark:text-foreground"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium opacity-75">
                  {t('nav.currentStreakLabel', 'Current streak')}
                </span>
                <Flame className="h-3.5 w-3.5 shrink-0 text-amber-400 dark:text-primary" />
              </div>
              <p className="mt-1 text-2xl font-bold leading-none tracking-tight tabular-nums">
                {t('nav.streakDays', '{{count}} days', {
                  count: streak.current,
                })}
              </p>
              <p className="mt-1.5 text-[11px] leading-snug opacity-75">
                {streak.current > 0 && streak.sinceLabel
                  ? t(
                      'nav.streakSince',
                      'Logged something every day since {{date}}.',
                      { date: streak.sinceLabel }
                    )
                  : t(
                      'nav.streakEmptyHint',
                      'Log a meal, drink, or workout to start.'
                    )}
              </p>
            </button>
          ))}

        {footerItems.map((item) => (
          <SidebarNavButton
            key={item.value}
            item={item}
            active={isActive(item.value)}
            collapsed={collapsed}
            onClick={() => onNavigate(item.value)}
          />
        ))}

        {collapsed ? (
          <div className="mt-1 flex flex-col items-center gap-0.5 border-t border-sidebar-border/70 pt-1.5">
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onShowNewReleaseDialog}
                  aria-label={t('release.whatsNew', "What's New")}
                  className="grid h-8 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {t('release.whatsNew', "What's New")}
              </TooltipContent>
            </Tooltip>
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onShowAboutDialog}
                  aria-label={t(
                    'nav.sparkyFitnessV',
                    'SparkyFitness v{{version}}',
                    { version: appVersion ?? '' }
                  )}
                  className="grid h-8 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">v{appVersion ?? '—'}</TooltipContent>
            </Tooltip>
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <a
                  href="https://codewithcj.github.io/SparkyFitness/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t('layout.docs', 'Docs')}
                  className="grid h-8 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                </a>
              </TooltipTrigger>
              <TooltipContent side="right">
                {t('layout.docs', 'Docs')}
              </TooltipContent>
            </Tooltip>
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <a
                  href="https://weblate.sparkyfitness.com/engage/sparkyfitness/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t('layout.translate', 'Translate')}
                  className="grid h-8 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                >
                  <Languages className="h-3.5 w-3.5" />
                </a>
              </TooltipTrigger>
              <TooltipContent side="right">
                {t('layout.translate', 'Translate')}
              </TooltipContent>
            </Tooltip>
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <a
                  href="https://github.com/CodeWithCJ/SparkyFitness"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="grid h-8 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                >
                  <Star className="h-3.5 w-3.5" />
                </a>
              </TooltipTrigger>
              <TooltipContent side="right">GitHub</TooltipContent>
            </Tooltip>
            {showSponsorButton && (
              <Tooltip delayDuration={150}>
                <TooltipTrigger asChild>
                  <a
                    href="https://github.com/sponsors/CodeWithCJ"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('layout.sponsor', 'Sponsor')}
                    className="grid h-8 w-10 place-items-center rounded-xl text-rose-500 transition-colors hover:bg-rose-500/10"
                  >
                    <Heart className="h-3.5 w-3.5" />
                  </a>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {t('layout.sponsor', 'Sponsor')}
                </TooltipContent>
              </Tooltip>
            )}
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label={t('nav.expandSidebar', 'Expand sidebar')}
                  className="grid h-9 w-10 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {t('nav.expandSidebar', 'Expand sidebar')}
              </TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <div className="mt-1.5 space-y-1.5 border-t border-sidebar-border/70 px-2 pt-2 text-[11px] text-muted-foreground">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <button
                type="button"
                className="font-medium hover:text-foreground hover:underline"
                onClick={onShowAboutDialog}
                title={t('nav.sparkyFitnessV', 'SparkyFitness v{{version}}', {
                  version: appVersion ?? '',
                })}
              >
                v{appVersion ?? '—'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                className="hover:text-foreground hover:underline"
                onClick={onShowNewReleaseDialog}
              >
                {t('release.whatsNew', "What's New")}
              </button>
            </div>
            <div className="flex items-center gap-1">
              <a
                href="https://codewithcj.github.io/SparkyFitness/"
                target="_blank"
                rel="noopener noreferrer"
                title={t('layout.docs', 'Docs')}
                aria-label={t('layout.docs', 'Docs')}
                className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
              >
                <BookOpen className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://weblate.sparkyfitness.com/engage/sparkyfitness/"
                target="_blank"
                rel="noopener noreferrer"
                title={t('layout.translate', 'Translate')}
                aria-label={t('layout.translate', 'Translate')}
                className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
              >
                <Languages className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://github.com/CodeWithCJ/SparkyFitness"
                target="_blank"
                rel="noopener noreferrer"
                title="GitHub"
                aria-label="GitHub"
                className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
              >
                <Star className="h-3.5 w-3.5" />
              </a>
              {showSponsorButton && (
                <a
                  href="https://github.com/sponsors/CodeWithCJ"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Sponsor"
                  aria-label="Sponsor"
                  className="grid h-6 w-6 place-items-center rounded-md text-pink-500 transition-colors hover:bg-sidebar-accent"
                >
                  <Heart className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
