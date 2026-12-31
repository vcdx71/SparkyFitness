import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * Editorial page header matching the Overview & Medications visual rhythm:
 * tracked uppercase eyebrow, bold display title, optional subtitle, and
 * right-aligned action / date controls.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-wrap items-end justify-between gap-x-3 gap-y-2.5 sm:gap-x-4 sm:gap-y-3',
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          {eyebrow}
        </p>
        <h1 className="mt-0.5 text-xl font-bold leading-tight tracking-tight text-foreground sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}

type SectionIconTone =
  'primary' | 'amber' | 'emerald' | 'sky' | 'rose' | 'violet';

const ICON_TONE_CLASS: Record<SectionIconTone, string> = {
  primary: 'bg-primary/12 text-primary',
  amber: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
  emerald: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  sky: 'bg-sky-500/12 text-sky-600 dark:text-sky-400',
  rose: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
  violet: 'bg-violet-500/12 text-violet-600 dark:text-violet-400',
};

interface SectionHeaderProps {
  icon?: LucideIcon;
  tone?: SectionIconTone;
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/**
 * Signature card header matching Overview & Medications cards:
 * soft tinted rounded-xl icon badge + uppercase tracked eyebrow + bold title +
 * optional right-aligned pill action.
 */
export function SectionHeader({
  icon: Icon,
  tone = 'primary',
  eyebrow,
  title,
  description,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3',
        className
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <span
            className={cn(
              'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
              ICON_TONE_CLASS[tone]
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
            {eyebrow}
          </p>
          <h2 className="truncate text-base sm:text-lg font-bold leading-tight tracking-tight text-foreground">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      </div>
      {action && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {action}
        </div>
      )}
    </div>
  );
}
