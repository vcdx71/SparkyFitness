import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { useWebFeatures } from '@/hooks/Settings/useWebFeatures';
import { DoctorReportDialog } from './DoctorReportDialog';

/** Opens the printable report. Owner only, and not with all of its features turned off. */
export function DoctorReportButton() {
  const { t } = useTranslation();
  const { isActingOnBehalf } = useActiveUser();
  const { isShown } = useWebFeatures();
  const [open, setOpen] = useState(false);
  if (isActingOnBehalf) return null;
  if (
    !isShown('bloodPressure') &&
    !isShown('medications') &&
    !isShown('bowelTracking')
  )
    return null;
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="h-8 sm:h-9 gap-1.5 rounded-full bg-card px-3 text-xs font-semibold"
        onClick={() => setOpen(true)}
      >
        <FileText className="h-3.5 w-3.5" />
        {t('doctorReport.open', 'Doctor report')}
      </Button>
      {open && <DoctorReportDialog onClose={() => setOpen(false)} />}
    </>
  );
}
