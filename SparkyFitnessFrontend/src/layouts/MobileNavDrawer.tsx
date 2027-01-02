import type React from 'react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  ChevronRight,
  Flame,
  Gift,
  Heart,
  Languages,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { NavEntry, NavSection, SidebarStreakInfo } from './SidebarNav';

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  variant?: 'sheet' | 'drawer';
  sections: NavSection[];
  footerItems: NavEntry[];
  streak?: SidebarStreakInfo | null;
  onAskSparky?: () => void;
  sparkyUnreadCount?: number;
  isActive: (path: string) => boolean;
  onNavigate: (path: string) => void;
  appVersion?: string;
  onShowAboutDialog: () => void;
  onShowNewReleaseDialog: () => void;
  showSponsorButton?: boolean;
}

const SECTION_ICON_TONE: Record<string, string> = {
  daily: 'bg-primary/15 text-primary',
  library: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  health: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  progress: 'bg-violet-500/15 text-violet-600 dark:text-violet-400',
  shared: 'bg-primary/15 text-primary',
};

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({
  open,
  onClose,
  variant = 'sheet',
  sections,
  footerItems,
  streak,
  onAskSparky,
  sparkyUnreadCount = 0,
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

  const handleAskSparky = () => {
    onClose();
    onAskSparky?.();
  };

  if (variant === 'drawer') {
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
            {onAskSparky && (
              <button
                type="button"
                onClick={handleAskSparky}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/15"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="h-[18px] w-[18px] shrink-0" />
                  <span>{t('nav.askSparky', 'Ask Sparky')}</span>
                </span>
                {sparkyUnreadCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                    {sparkyUnreadCount > 9 ? '9+' : sparkyUnreadCount}
                  </span>
                )}
              </button>
            )}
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
            {streak && streak.current > 0 && (
              <button
                type="button"
                onClick={() => go(streak.targetPath)}
                className="mb-2 flex w-full items-center justify-between rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary"
              >
                <span className="flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5" />
                  {t('nav.streakDays', '{{count}} days', {
                    count: streak.current,
                  })}
                </span>
                <ChevronRight className="h-3.5 w-3.5 opacity-70" />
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
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="font-medium hover:text-foreground hover:underline"
                  onClick={() => {
                    onClose();
                    onShowAboutDialog();
                  }}
                >
                  v{appVersion ?? '—'}
                </button>
                <a
                  href="https://codewithcj.github.io/SparkyFitness/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title={t('layout.docs', 'Docs')}
                  aria-label={t('layout.docs', 'Docs')}
                  className="ml-1 grid h-7 w-7 place-items-center rounded-md hover:bg-sidebar-accent hover:text-foreground"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                </a>
                <a
                  href="https://weblate.sparkyfitness.com/engage/sparkyfitness/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title={t('layout.translate', 'Translate')}
                  aria-label={t('layout.translate', 'Translate')}
                  className="grid h-7 w-7 place-items-center rounded-md hover:bg-sidebar-accent hover:text-foreground"
                >
                  <Languages className="h-3.5 w-3.5" />
                </a>
                <a
                  href="https://github.com/CodeWithCJ/SparkyFitness"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="GitHub"
                  aria-label="GitHub"
                  className="grid h-7 w-7 place-items-center rounded-md hover:bg-sidebar-accent hover:text-foreground"
                >
                  <Star className="h-3.5 w-3.5" />
                </a>
                {showSponsorButton && (
                  <a
                    href="https://github.com/sponsors/CodeWithCJ"
                    target="_blank"
                    rel="noopener noreferrer"
                    title={t('layout.sponsor', 'Sponsor')}
                    aria-label={t('layout.sponsor', 'Sponsor')}
                    className="grid h-7 w-7 place-items-center rounded-md text-rose-500 hover:bg-rose-500/10"
                  >
                    <Heart className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
              <button
                type="button"
                className="shrink-0 hover:text-foreground hover:underline"
                onClick={() => {
                  onClose();
                  onShowNewReleaseDialog();
                }}
              >
                {t('release.whatsNew', "What's New")}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t('nav.allSections', 'All sections')}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-x-0 bottom-0 flex max-h-[84vh] flex-col rounded-t-3xl border-t border-border/80 bg-card shadow-2xl pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex justify-center pt-2.5 pb-1">
          <span
            className="h-1 w-10 rounded-full bg-border"
            aria-hidden="true"
          />
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 pb-3 pt-1">
          <button
            type="button"
            onClick={() => go('/')}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/15">
              <img
                src="/images/SparkyFitness.webp"
                alt={t('mainLayout.sparkyFitnessLogo', 'SparkyFitness Logo')}
                width={22}
                height={26}
                className="h-6 w-5 object-contain"
              />
            </span>
            <span className="truncate text-base font-bold tracking-tight text-foreground">
              SparkyFitness
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            {streak && streak.current > 0 && (
              <button
                type="button"
                onClick={() => go(streak.targetPath)}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary tabular-nums transition-colors hover:bg-primary/15"
              >
                <Flame className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {t('nav.streakDays', '{{count}} days', {
                    count: streak.current,
                  })}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('common.close', 'Close')}
              className="grid h-8 w-8 place-items-center rounded-full bg-muted/70 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
          {sections.map((section, idx) => {
            const toneClass =
              SECTION_ICON_TONE[section.id] ?? 'bg-primary/15 text-primary';
            const hasDailySection = sections.some((s) => s.id === 'daily');
            const showAskSparkyInSection =
              Boolean(onAskSparky) &&
              (section.id === 'daily' || (!hasDailySection && idx === 0));
            return (
              <div key={section.id}>
                <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {section.label}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {showAskSparkyInSection && (
                    <button
                      type="button"
                      onClick={handleAskSparky}
                      className="flex items-center gap-2.5 rounded-2xl border border-border/80 bg-muted/30 px-3 py-3 text-left text-sm font-medium text-foreground transition-colors active:scale-[0.99] hover:bg-muted/60"
                    >
                      <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                        <Sparkles className="h-4 w-4" />
                        {sparkyUnreadCount > 0 && (
                          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                            {sparkyUnreadCount > 9 ? '9+' : sparkyUnreadCount}
                          </span>
                        )}
                      </span>
                      <span className="truncate">
                        {t('nav.askSparky', 'Ask Sparky')}
                      </span>
                    </button>
                  )}
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.value);
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => go(item.value)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-2.5 rounded-2xl border px-3 py-3 text-left text-sm transition-colors active:scale-[0.99]',
                          active
                            ? 'border-primary/45 bg-primary/10 font-semibold text-primary'
                            : 'border-border/80 bg-muted/30 font-medium text-foreground hover:bg-muted/60'
                        )}
                      >
                        <span
                          className={cn(
                            'grid h-8 w-8 shrink-0 place-items-center rounded-full',
                            active
                              ? 'bg-primary text-primary-foreground'
                              : toneClass
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 space-y-2 border-t border-border/60 px-4 pt-3 pb-1">
          {footerItems.length > 0 && (
            <div className="space-y-1.5">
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
                      'flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-sm transition-colors',
                      active
                        ? 'border-primary/45 bg-primary/10 font-semibold text-primary'
                        : 'border-border/80 bg-muted/35 font-medium text-foreground hover:bg-muted/65'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 px-1 pt-1 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="font-medium hover:text-foreground hover:underline"
                onClick={() => {
                  onClose();
                  onShowAboutDialog();
                }}
              >
                v{appVersion ?? '—'}
              </button>
              <a
                href="https://codewithcj.github.io/SparkyFitness/"
                target="_blank"
                rel="noopener noreferrer"
                title={t('layout.docs', 'Docs')}
                aria-label={t('layout.docs', 'Docs')}
                className="ml-1 grid h-7 w-7 place-items-center rounded-md hover:bg-accent hover:text-foreground"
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
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              onClick={() => {
                onClose();
                onShowNewReleaseDialog();
              }}
            >
              <Gift className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{t('release.whatsNew', "What's New")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
