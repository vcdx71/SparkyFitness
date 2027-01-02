import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu, Plus, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { WebMobileNavStyle } from '@workspace/shared';
import { cn } from '@/lib/utils';
import type { NavEntry } from './SidebarNav';

export interface MobileQuickLogAction {
  id: string;
  label: string;
  icon: LucideIcon;
  toneClass: string;
  onSelect: () => void;
}

export interface MobileFloatingSparkyAction {
  onPress: () => void;
  unreadCount: number;
}

interface MobileFloatingDockProps {
  style: WebMobileNavStyle;
  primaryTabs: NavEntry[];
  isActive: (path: string) => boolean;
  onNavigate: (path: string) => void;
  onOpenMenu: () => void;
  isMenuOpen: boolean;
  quickLogActions: MobileQuickLogAction[];
  floatingSparky: MobileFloatingSparkyAction | null;
  activePathname: string;
  selectedDateRelation?: string;
}

/**
 * Matches the mobile app's HideableTabBar: only hide on scroll on daily feed
 * routes, never on Settings / Library / Reports where controls sit near the
 * bottom of the page.
 */
const HIDE_ON_SCROLL_ROUTES = new Set(['/', '/journal']);

const SparkyStarSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    className={className ?? 'h-[22px] w-[22px]'}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
  </svg>
);

export const MobileFloatingDock: React.FC<MobileFloatingDockProps> = ({
  style,
  primaryTabs,
  isActive,
  onNavigate,
  onOpenMenu,
  isMenuOpen,
  quickLogActions,
  floatingSparky,
  activePathname,
  selectedDateRelation = 'today',
}) => {
  const { t } = useTranslation();
  const [hiddenState, setHiddenState] = useState<{
    path: string;
    hidden: boolean;
  }>({ path: activePathname, hidden: false });
  const [quickLogOpenedAtPath, setQuickLogOpenedAtPath] = useState<
    string | null
  >(null);
  const lastScrollY = useRef(0);

  const isQuickLogOpen = quickLogOpenedAtPath === activePathname;
  const allowHideOnScroll =
    style !== 'drawer' && HIDE_ON_SCROLL_ROUTES.has(activePathname);
  const hiddenOnScroll =
    allowHideOnScroll &&
    hiddenState.path === activePathname &&
    hiddenState.hidden;

  useEffect(() => {
    if (typeof window === 'undefined' || !allowHideOnScroll) return;
    lastScrollY.current = window.scrollY;
    const handleScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY.current;
      const nearBottom =
        window.innerHeight + y >= document.documentElement.scrollHeight - 48;
      if (y < 32 || delta < -6 || nearBottom) {
        setHiddenState({ path: activePathname, hidden: false });
      } else if (y > 48 && delta > 8) {
        setHiddenState({ path: activePathname, hidden: true });
      }
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [allowHideOnScroll, activePathname]);

  useEffect(() => {
    if (!isQuickLogOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickLogOpenedAtPath(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQuickLogOpen]);

  const anyPrimaryActive = primaryTabs.some((tab) => isActive(tab.value));
  const menuHighlighted = isMenuOpen || !anyPrimaryActive;
  const dockHidden = hiddenOnScroll && !isMenuOpen && !isQuickLogOpen;

  const renderSparkyCircle = (extraClassName?: string) => {
    if (!floatingSparky) return null;
    return (
      <button
        type="button"
        data-testid="mobile-floating-sparky"
        onClick={floatingSparky.onPress}
        aria-label={t('chatbot.open', 'Open AI Chat')}
        className={cn(
          'pointer-events-auto relative grid h-12 w-12 shrink-0 place-items-center rounded-full border-[1.5px] border-primary/45 bg-card/95 text-primary shadow-lg backdrop-blur-md transition-transform active:scale-95 hover:border-primary/70',
          extraClassName
        )}
      >
        <SparkyStarSvg className="h-[22px] w-[22px]" />
        {floatingSparky.unreadCount > 0 && (
          <span
            data-testid="mobile-sparky-unread-badge"
            className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white shadow"
          >
            {floatingSparky.unreadCount > 9 ? '9+' : floatingSparky.unreadCount}
          </span>
        )}
      </button>
    );
  };

  const quickLogSheet = isQuickLogOpen ? (
    <div
      className="fixed inset-0 z-50 md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t('nav.quickLog', 'Quick Log')}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={() => setQuickLogOpenedAtPath(null)}
        aria-hidden="true"
      />
      <div className="fixed inset-x-0 bottom-0 flex max-h-[75vh] flex-col rounded-t-3xl border-t border-border/80 bg-card shadow-2xl pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex justify-center pt-2.5 pb-1">
          <span
            className="h-1 w-10 rounded-full bg-border"
            aria-hidden="true"
          />
        </div>
        <div className="flex items-center justify-between px-5 pb-3 pt-1">
          <h2 className="text-base font-bold tracking-tight text-foreground">
            {t('nav.quickLog', 'Quick Log')}
          </h2>
          <button
            type="button"
            onClick={() => setQuickLogOpenedAtPath(null)}
            aria-label={t('common.close', 'Close')}
            className="grid h-8 w-8 place-items-center rounded-full bg-muted/70 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 overflow-y-auto px-4 pb-3">
          {quickLogActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => {
                  setQuickLogOpenedAtPath(null);
                  action.onSelect();
                }}
                className="flex items-center gap-3 rounded-2xl border border-border/80 bg-muted/35 px-3.5 py-3.5 text-left transition-colors active:scale-[0.99] hover:bg-muted/65"
              >
                <span
                  className={cn(
                    'grid h-9 w-9 shrink-0 place-items-center rounded-full',
                    action.toneClass
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="truncate text-sm font-semibold text-foreground">
                  {action.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  ) : null;

  if (style === 'drawer') {
    if (!floatingSparky) return null;
    return (
      <div
        data-testid="mobile-floating-dock"
        className="pointer-events-none fixed right-4 bottom-0 z-30 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden"
      >
        {renderSparkyCircle()}
      </div>
    );
  }

  if (style === 'classic') {
    const firstHalf = primaryTabs.slice(0, 2);
    const secondHalf = primaryTabs.slice(2);
    return (
      <>
        <div
          data-testid="mobile-floating-dock"
          className={cn(
            'pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col transition-transform duration-200 ease-out md:hidden',
            dockHidden ? 'translate-y-44' : 'translate-y-0'
          )}
        >
          {floatingSparky && (
            <div className="flex justify-end px-4 pb-2.5">
              {renderSparkyCircle()}
            </div>
          )}
          <nav
            aria-label={t('nav.allSections', 'All sections')}
            className={cn(
              'pointer-events-auto flex items-center justify-around border-t bg-card/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur-md transition-colors',
              selectedDateRelation === 'today' && 'border-border/80',
              selectedDateRelation === 'past' &&
                'border-date-past/70 bg-date-past/10',
              selectedDateRelation === 'future' &&
                'border-date-future/70 bg-date-future/10'
            )}
          >
            {firstHalf.map((tab) => {
              const Icon = tab.icon;
              const active = isActive(tab.value) && !isMenuOpen;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => onNavigate(tab.value)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1 transition-colors',
                    active
                      ? 'text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-[22px] w-[22px] shrink-0',
                      active ? 'stroke-[2.25]' : 'stroke-[1.9]'
                    )}
                  />
                  <span
                    className={cn(
                      'max-w-full truncate px-0.5 text-[11px] leading-tight',
                      active ? 'font-semibold' : 'font-medium'
                    )}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}

            {quickLogActions.length > 0 && (
              <div className="flex flex-1 justify-center">
                <button
                  type="button"
                  onClick={() => setQuickLogOpenedAtPath(activePathname)}
                  aria-label={t('nav.quickLog', 'Quick Log')}
                  aria-expanded={isQuickLogOpen}
                  className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform active:scale-95"
                >
                  <Plus className="h-5 w-5 stroke-[2.35]" />
                </button>
              </div>
            )}

            {secondHalf.map((tab) => {
              const Icon = tab.icon;
              const active = isActive(tab.value) && !isMenuOpen;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => onNavigate(tab.value)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1 transition-colors',
                    active
                      ? 'text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-[22px] w-[22px] shrink-0',
                      active ? 'stroke-[2.25]' : 'stroke-[1.9]'
                    )}
                  />
                  <span
                    className={cn(
                      'max-w-full truncate px-0.5 text-[11px] leading-tight',
                      active ? 'font-semibold' : 'font-medium'
                    )}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenMenu}
              aria-expanded={isMenuOpen}
              aria-label={t('nav.allSections', 'All sections')}
              className={cn(
                'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1 transition-colors',
                menuHighlighted
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Menu
                className={cn(
                  'h-[22px] w-[22px] shrink-0',
                  menuHighlighted ? 'stroke-[2.25]' : 'stroke-[1.9]'
                )}
              />
              <span
                className={cn(
                  'max-w-full truncate px-0.5 text-[11px] leading-tight',
                  menuHighlighted ? 'font-semibold' : 'font-medium'
                )}
              >
                {t('nav.menuShort', 'Menu')}
              </span>
            </button>
          </nav>
        </div>
        {quickLogSheet}
      </>
    );
  }

  return (
    <>
      <div
        data-testid="mobile-floating-dock"
        className={cn(
          'pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end gap-2.5 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 transition-transform duration-200 ease-out md:hidden',
          dockHidden ? 'translate-y-44' : 'translate-y-0'
        )}
      >
        <nav
          aria-label={t('nav.allSections', 'All sections')}
          className={cn(
            'pointer-events-auto flex h-[62px] flex-1 items-center justify-around rounded-full border bg-card/95 px-2 shadow-xl backdrop-blur-md transition-colors',
            selectedDateRelation === 'today' && 'border-border/80',
            selectedDateRelation === 'past' &&
              'border-date-past/70 bg-date-past/10',
            selectedDateRelation === 'future' &&
              'border-date-future/70 bg-date-future/10'
          )}
        >
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.value) && !isMenuOpen;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => onNavigate(tab.value)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 transition-colors',
                  active
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon
                  className={cn(
                    'h-[22px] w-[22px] shrink-0 transition-colors',
                    active ? 'stroke-[2.25]' : 'stroke-[1.9]'
                  )}
                />
                <span
                  className={cn(
                    'max-w-full truncate px-0.5 text-[11px] leading-tight',
                    active ? 'font-semibold' : 'font-medium'
                  )}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenMenu}
            aria-expanded={isMenuOpen}
            aria-label={t('nav.allSections', 'All sections')}
            className={cn(
              'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 transition-colors',
              menuHighlighted
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Menu
              className={cn(
                'h-[22px] w-[22px] shrink-0 transition-colors',
                menuHighlighted ? 'stroke-[2.25]' : 'stroke-[1.9]'
              )}
            />
            <span
              className={cn(
                'max-w-full truncate px-0.5 text-[11px] leading-tight',
                menuHighlighted ? 'font-semibold' : 'font-medium'
              )}
            >
              {t('nav.menuShort', 'Menu')}
            </span>
          </button>
        </nav>

        {(quickLogActions.length > 0 || floatingSparky) && (
          <div className="pointer-events-none flex shrink-0 flex-col items-center">
            {renderSparkyCircle(quickLogActions.length > 0 ? 'mb-2.5' : '')}
            {quickLogActions.length > 0 && (
              <button
                type="button"
                onClick={() => setQuickLogOpenedAtPath(activePathname)}
                aria-label={t('nav.quickLog', 'Quick Log')}
                aria-expanded={isQuickLogOpen}
                className="pointer-events-auto grid h-14 w-14 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform active:scale-95 hover:opacity-95"
              >
                <Plus className="h-6 w-6 stroke-[2.35]" />
              </button>
            )}
          </div>
        )}
      </div>
      {quickLogSheet}
    </>
  );
};
