import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';
import type { Injury } from '@workspace/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import PainCheckin from './PainCheckin';

/** The Diary card: one question per open injury, for the day shown. */
const InjuryCheckinCard = ({
  injuries,
  date,
}: {
  injuries: Injury[];
  date: string;
}) => {
  const { t } = useTranslation();
  return (
    <Card className="h-full overflow-auto">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base text-foreground">
          <Activity className="h-4 w-4 text-rose-500" />
          {t('injuries.title', 'Injuries')}
        </CardTitle>
        <Link
          to="/injuries"
          className="text-xs font-semibold text-primary hover:underline"
        >
          {t('injuries.view', 'View')}
        </Link>
      </CardHeader>
      <CardContent className="space-y-4">
        {injuries.map((injury) => (
          <PainCheckin
            key={`${injury.id}-${date}`}
            injury={injury}
            date={date}
          />
        ))}
      </CardContent>
    </Card>
  );
};

export default InjuryCheckinCard;
