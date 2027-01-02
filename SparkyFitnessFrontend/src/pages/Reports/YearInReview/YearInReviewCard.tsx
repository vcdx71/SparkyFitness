import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles, X } from 'lucide-react';
import { isYearInReviewPromoted, yearInReviewYear } from '@workspace/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { useWebFeatures } from '@/hooks/Settings/useWebFeatures';
import { useUserToday } from '@/hooks/useUserToday';
import {
  dismissReviewCard,
  wasReviewCardDismissed,
} from '@/utils/seasonalStorage';
import { YearInReviewDialog } from './YearInReviewDialog';

/** The Diary's offer of Year in Review, Dec 26 to Jan 15, until dismissed. */
export function YearInReviewCard() {
  const { activeUserId, isActingOnBehalf } = useActiveUser();
  const { isEnabled } = useWebFeatures();
  const today = useUserToday();
  if (
    !activeUserId ||
    isActingOnBehalf ||
    !isEnabled('seasonal') ||
    !isYearInReviewPromoted(today)
  ) {
    return null;
  }
  const year = yearInReviewYear(today);
  return (
    <Offer key={`${activeUserId}-${year}`} userId={activeUserId} year={year} />
  );
}

function Offer({ userId, year }: { userId: string; year: number }) {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(() =>
    wasReviewCardDismissed(userId, year)
  );
  const [open, setOpen] = useState(false);
  if (dismissed) return null;
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1 font-semibold">
          {t('yearInReview.cardTitle', {
            year,
            defaultValue: 'Your {{year}} in review',
          })}
        </p>
        <Button
          size="sm"
          className="rounded-full"
          onClick={() => setOpen(true)}
        >
          {t('yearInReview.view', 'View')}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full"
          aria-label={t('yearInReview.dismiss', 'Dismiss')}
          onClick={() => {
            dismissReviewCard(userId, year);
            setDismissed(true);
          }}
        >
          <X className="h-4 w-4" />
        </Button>
      </CardContent>
      {open && (
        <YearInReviewDialog year={year} onClose={() => setOpen(false)} />
      )}
    </Card>
  );
}
