import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu, Plus, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { NavEntry } from './SidebarNav';

export interface MobileQuickLogAction {
  id: string;
  label: string;
  icon: LucideIcon;
  toneClass: string;
  onSelect: () => void;
}

interface MobileFloatingDockProps {
  primaryTabs: NavEntry[];
  isActive: (path: string) => boolean;
  onNavigate: (path: string) => void;
  onOpenMenu: () => void;
  isMenuOpen: boolean;
  quickLogActions: MobileQuickLogAction[];
  activePathname: string;
}

export const MobileFloatingDock: React.FC<MobileFloatingDockProps> = ({
  primaryTabs,
  isActive,
  onNavigate,
  onOpenMenu,
  isMenuOpen,
  quickLogActions,
  activePathname,
}) => {
  const { t } = useTranslation();
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [quickLogOpenedAtPath, setQuickLogOpenedAtPath] = useState<
    string | null
  >(null);
  const lastScrollY = useRef(0);

  const isQuickLogOpen = quickLogOpenedAtPath === activePathname;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    lastScrollY.current = window.scrollY;
    const handleScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY.current;
      if (y < 32 || delta < -6) {
        setHiddenOnScroll(false);
      } else if (y > 48 && delta > 8) {
        setHiddenOnScroll(true);
      }
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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

  return (
    <>
      <div
        data-testid="mobile-floating-dock"
        className={cn(
          'pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 transition-transform duration-200 ease-out md:hidden',
          dockHidden ? 'translate-y-28' : 'translate-y-0'
        )}
      >
        <nav
          aria-label={t('nav.allSections', 'All sections')}
          className="pointer-events-auto flex h-[62px] flex-1 items-center justify-around rounded-full border border-border/80 bg-card/95 px-2 shadow-xl backdrop-blur-md"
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

      {isQuickLogOpen && (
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
      )}
    </>
  );
};
