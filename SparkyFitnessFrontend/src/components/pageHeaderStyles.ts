import { cn } from '@/lib/utils';

/**
 * Shared container and button styles for pill-segmented sub-navigation bars
 * (Check-In, Reports, Medications, Settings).
 */
export const PILL_TAB_RAIL_CLASS =
  'inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto no-scrollbar rounded-2xl border border-border/70 bg-muted/45 p-1 sm:flex-wrap';

export function pillTabClass(isActive: boolean): string {
  return cn(
    'shrink-0 whitespace-nowrap rounded-xl px-3.5 h-9 gap-2 transition-all text-xs',
    isActive
      ? 'bg-card text-foreground shadow-xs ring-1 ring-border/75 font-semibold hover:bg-card'
      : 'text-muted-foreground hover:text-foreground hover:bg-background/60 font-medium'
  );
}

export function secondaryChipClass(isActive: boolean): string {
  return cn(
    'rounded-full px-3.5 h-8 transition-all text-xs border',
    isActive
      ? 'border-primary/35 bg-primary/12 text-primary font-semibold hover:bg-primary/18'
      : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/60 font-medium'
  );
}
