import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SectionHeader } from '@/components/PageHeader';
import { useActiveUser } from '@/contexts/ActiveUserContext';

/** The Exercises page's way into the training calendar. */
const TrainingCalendarEntry = () => {
  const { t } = useTranslation();
  const { hasPermission } = useActiveUser();
  if (!hasPermission('reports')) return null;
  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <SectionHeader
          icon={CalendarDays}
          tone="sky"
          eyebrow={t('pageHeader.sections.calendarEyebrow', 'Calendar')}
          title={t('trainingCalendar.title', 'Training calendar')}
          description={t(
            'trainingCalendar.entry.description',
            'See your runs and lifting sessions together, what you did, and which days work against each other.'
          )}
          action={
            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-full bg-card px-4"
            >
              <Link to="/exercises/training-calendar">
                {t('trainingCalendar.entry.open', 'Open training calendar')}
              </Link>
            </Button>
          }
        />
      </CardContent>
    </Card>
  );
};

export default TrainingCalendarEntry;
