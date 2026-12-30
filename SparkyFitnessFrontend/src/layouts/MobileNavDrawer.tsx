import type React from 'react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { BookOpen, Flame, Heart, Languages, Star, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { NavEntry, NavSection, SidebarStreakInfo } from './SidebarNav';

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  sections: NavSection[];
  footerItems: NavEntry[];
  streak?: SidebarStreakInfo | null;
  isActive: (path: string) => boolean;
  onNavigate: (path: string) => void;
  appVersion?: string;
  onShowAboutDialog: () => void;
  onShowNewReleaseDialog: () => void;
  showSponsorButton?: boolean;
}

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({
  open,
  onClose,
  sections,
  footerItems,
  streak,
  isActive,
  onNavigate,
  appVersion,
  onShowAboutDialog,
  onShowNewReleaseDialog,
  showSponsorButton = true,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const go = (path: string) => {
    onNavigate(path);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t('nav.allSections', 'All sections')}
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col border-r border-sidebar-border bg-card shadow-2xl">
        <div className="flex h-[58px] shrink-0 items-center justify-between border-b border-sidebar-border px-4">
          <button
            type="button"
            onClick={() => go('/')}
            className="flex items-center gap-2.5 text-left"
          >
            <img
              src="/images/SparkyFitness.webp"
              alt={t('mainLayout.sparkyFitnessLogo', 'SparkyFitness Logo')}
              width={28}
              height={34}
              className="h-8 w-7 object-contain"
            />
            <span className="text-base font-bold tracking-tight text-foreground">
              SparkyFitness
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close', 'Close')}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-3">
          {sections.map((section) => (
            <div key={section.id}>
              <p className="mb-1 px-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {section.label}
              </p>
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.value);
                  return (
                    <li key={item.value}>
                      <button
                        type="button"
                        onClick={() => go(item.value)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          active
                            ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm font-semibold'
                            : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                        )}
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 space-y-1 border-t border-sidebar-border px-3 py-3">
          {streak && (
            <button
              type="button"
              onClick={() => go(streak.targetPath)}
              className="mb-2 block w-full rounded-2xl bg-foreground px-3.5 py-3 text-left text-background shadow-sm transition-all hover:opacity-95 dark:border dark:border-primary/30 dark:bg-card dark:bg-gradient-to-br dark:from-primary/18 dark:via-card dark:to-card dark:text-foreground"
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
          )}
          {footerItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.value);
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => go(item.value)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm font-semibold'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="flex items-center justify-between gap-2 px-2 pt-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="hover:text-foreground hover:underline"
                onClick={() => {
                  onClose();
                  onShowAboutDialog();
                }}
              >
                v{appVersion ?? '—'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                className="hover:text-foreground hover:underline"
                onClick={() => {
                  onClose();
                  onShowNewReleaseDialog();
                }}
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
                className="grid h-7 w-7 place-items-center rounded-md hover:bg-accent hover:text-foreground"
              >
                <BookOpen className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://weblate.sparkyfitness.com/engage/sparkyfitness/"
                target="_blank"
                rel="noopener noreferrer"
                title={t('layout.translate', 'Translate')}
                aria-label={t('layout.translate', 'Translate')}
                className="grid h-7 w-7 place-items-center rounded-md hover:bg-accent hover:text-foreground"
              >
                <Languages className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://github.com/CodeWithCJ/SparkyFitness"
                target="_blank"
                rel="noopener noreferrer"
                title="GitHub"
                aria-label="GitHub"
                className="grid h-7 w-7 place-items-center rounded-md hover:bg-accent hover:text-foreground"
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
                  className="grid h-7 w-7 place-items-center rounded-md text-pink-500 hover:bg-accent"
                >
                  <Heart className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
