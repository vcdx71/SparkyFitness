import type React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HeaderLinkPillProps {
  href: string;
  label: string;
  icon: LucideIcon;
  className?: string;
  iconClassName?: string;
}

const HeaderLinkPill: React.FC<HeaderLinkPillProps> = ({
  href,
  label,
  icon: Icon,
  className,
  iconClassName,
}) => {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/50 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer',
        className
      )}
    >
      <Icon className={cn('h-4 w-4', iconClassName)} />
      <span>{label}</span>
    </a>
  );
};

export default HeaderLinkPill;
