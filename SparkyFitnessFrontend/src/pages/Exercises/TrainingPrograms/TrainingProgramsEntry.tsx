import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Footprints } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SectionHeader } from '@/components/PageHeader';

/** The Exercises page's way into the training programs page. */
const TrainingProgramsEntry = () => {
  const { t } = useTranslation();
  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <SectionHeader
          icon={Footprints}
          tone="emerald"
          eyebrow={t('pageHeader.eyebrows.exercises', 'Training Library')}
          title={t('trainingPrograms.entry.title', 'Training programs')}
          description={t(
            'trainingPrograms.entry.description',
            'Follow a run or walk plan that builds up week by week, with a calendar and the workout in your Diary.'
          )}
          action={
            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-full bg-card px-4"
            >
              <Link to="/exercises/training-programs">
                {t('trainingPrograms.entry.open', 'Open training programs')}
              </Link>
            </Button>
          }
        />
      </CardContent>
    </Card>
  );
};

export default TrainingProgramsEntry;
