import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Dumbbell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SectionHeader } from '@/components/PageHeader';

/** The Exercises page's way into the ready-made workout programs. */
const WorkoutSplitsEntry = () => {
  const { t } = useTranslation();
  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <SectionHeader
          icon={Dumbbell}
          tone="primary"
          eyebrow={t('pageHeader.eyebrows.exercises', 'Training Library')}
          title={t('workoutSplits.entry.title', 'Ready-made workout programs')}
          description={t(
            'workoutSplits.entry.description',
            'New to strength training? Pick a split such as full body, upper/lower or push/pull/legs and add it to your presets and plans in one step.'
          )}
          action={
            <div className="flex flex-wrap gap-2">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full bg-card px-4"
              >
                <Link to="/exercises/workout-splits/finder">
                  {t('workoutSplits.entry.finder', 'Find my program')}
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full bg-card px-4"
              >
                <Link to="/exercises/workout-splits">
                  {t('workoutSplits.entry.open', 'Browse programs')}
                </Link>
              </Button>
            </div>
          }
        />
      </CardContent>
    </Card>
  );
};

export default WorkoutSplitsEntry;
