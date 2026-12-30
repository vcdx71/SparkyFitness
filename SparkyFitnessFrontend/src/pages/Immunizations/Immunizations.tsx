import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileSpreadsheet,
  FileUp,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  immunizationDueStatus,
  immunizationsWithOpenDueDates,
  todayInZone,
  type ImmunizationResponse,
} from '@workspace/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import ConfirmationDialog from '@/components/ui/ConfirmationDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import {
  useDeleteImmunization,
  useImmunizations,
} from '@/hooks/Immunizations/useImmunizations';
import ImmunizationDialog from './ImmunizationDialog';
import ImmunizationImportDialog from './ImmunizationImportDialog';
import ClinicalRecordImportDialog from '@/pages/Settings/ClinicalRecordImportDialog';
import { PageHeader, SectionHeader } from '@/components/PageHeader';

const ImmunizationsPage = () => {
  const { t } = useTranslation();
  const { timezone } = usePreferences();
  const { activeUserId } = useActiveUser();
  const immunizations = useImmunizations();
  const deleteMutation = useDeleteImmunization();

  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [clinicalImportOpen, setClinicalImportOpen] = useState(false);
  const [editing, setEditing] = useState<ImmunizationResponse | null>(null);
  const [deleting, setDeleting] = useState<ImmunizationResponse | null>(null);

  const today = todayInZone(timezone);
  const records = immunizations.data ?? [];
  const openDueIds = new Set(
    immunizationsWithOpenDueDates(records).map((r) => r.id)
  );

  const dueBadge = (record: ImmunizationResponse) => {
    if (!openDueIds.has(record.id)) return null;
    const status = immunizationDueStatus(record.next_due_on, today);
    if (status === 'overdue') {
      return (
        <Badge variant="destructive">
          {t('immunizations.status.overdue', 'Overdue')}
        </Badge>
      );
    }
    if (status === 'due_soon') {
      return (
        <Badge variant="secondary">
          {t('immunizations.status.dueSoon', 'Due soon')}
        </Badge>
      );
    }
    return null;
  };

  const overdueCount = records.filter(
    (r) =>
      openDueIds.has(r.id) &&
      immunizationDueStatus(r.next_due_on, today) === 'overdue'
  ).length;
  const dueSoonCount = records.filter(
    (r) =>
      openDueIds.has(r.id) &&
      immunizationDueStatus(r.next_due_on, today) === 'due_soon'
  ).length;
  const attentionCount = overdueCount + dueSoonCount;
  const upToDateCount = Math.max(0, records.length - attentionCount);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('pageHeader.eyebrows.immunizations', 'Health Records')}
        title={t('nav.immunizations', 'Immunizations')}
        description={t(
          'pageHeader.subtitles.immunizations',
          'Keep vaccine records and upcoming due dates in one place.'
        )}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full bg-card h-9 px-3.5"
              onClick={() => setImportOpen(true)}
            >
              <FileUp className="mr-1.5 h-4 w-4" />
              {t('immunizations.import.cta', 'Import from a record')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full bg-card h-9 px-3.5"
              onClick={() => setClinicalImportOpen(true)}
            >
              <FileSpreadsheet className="mr-1.5 h-4 w-4" />
              {t('immunizations.import.clinicalCta', 'From C-CDA (XML / zip)')}
            </Button>
            <Button
              size="sm"
              className="rounded-full h-9 px-4"
              onClick={() => setAddOpen(true)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {t('immunizations.add', 'Add immunization')}
            </Button>
          </div>
        }
      />

      {immunizations.isLoading ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : immunizations.isError ? (
        <Card>
          <CardContent
            role="alert"
            className="py-10 text-center text-destructive"
          >
            {t(
              'immunizations.loadFailed',
              'Could not load your immunizations.'
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <section className="sf-card rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
            <SectionHeader
              icon={ShieldCheck}
              tone="emerald"
              eyebrow={t('pageHeader.sections.recordsEyebrow', 'Records')}
              title={t('nav.immunizations', 'Immunizations')}
            />
            {records.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-border/70 py-10 text-center text-sm text-muted-foreground">
                {t(
                  'immunizations.empty',
                  'No immunizations yet. Add the vaccines you have had to keep them in one place.'
                )}
              </div>
            ) : (
              <ul
                className="mt-4 space-y-2.5"
                aria-label={t('nav.immunizations', 'Immunizations')}
              >
                {records.map((record) => (
                  <li
                    key={record.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-4 py-3 transition-colors hover:border-primary/35 hover:bg-muted/35"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {record.vaccine_name}
                          {record.dose_number
                            ? ` · ${t('immunizations.doseShort', 'Dose {{n}}', { n: record.dose_number })}`
                            : ''}
                        </span>
                        {dueBadge(record)}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {record.administered_on}
                        {record.administered_by
                          ? ` · ${record.administered_by}`
                          : ''}
                        {record.next_due_on
                          ? ` · ${t('immunizations.nextDueOn', 'Next due {{date}}', { date: record.next_due_on })}`
                          : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                        aria-label={t('common.edit', 'Edit')}
                        onClick={() => setEditing(record)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        aria-label={t(
                          'immunizations.deleteTitle',
                          'Delete immunization'
                        )}
                        onClick={() => setDeleting(record)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside className="space-y-4">
            <section className="sf-card rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
              <SectionHeader
                icon={ShieldCheck}
                tone="sky"
                eyebrow={t('pageHeader.sections.statusEyebrow', 'Overview')}
                title={t('pageHeader.sections.summaryTitle', 'Summary')}
              />
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
                    {t('pageHeader.sections.upToDateCount', 'Up to date')}
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {upToDateCount}
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
                    {t('pageHeader.sections.dueCount', 'Due / Overdue')}
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                    {attentionCount}
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      )}

      {(addOpen || editing) && (
        <ImmunizationDialog
          key={`${activeUserId ?? ''}:${editing?.id ?? 'new'}`}
          open
          onOpenChange={(open) => {
            if (!open) {
              setAddOpen(false);
              setEditing(null);
            }
          }}
          immunization={editing}
        />
      )}

      {importOpen && (
        <ImmunizationImportDialog
          key={activeUserId ?? ''}
          open
          onOpenChange={setImportOpen}
        />
      )}

      {clinicalImportOpen && (
        <ClinicalRecordImportDialog
          key={activeUserId ?? ''}
          open
          onOpenChange={setClinicalImportOpen}
        />
      )}

      <ConfirmationDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t('immunizations.deleteTitle', 'Delete immunization')}
        description={t(
          'immunizations.deleteMessage',
          'Delete this immunization record? This cannot be undone.'
        )}
        variant="destructive"
        confirmLabel={t('common.delete', 'Delete')}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
          setDeleting(null);
        }}
      />
    </div>
  );
};

// Remount the page per person so editing/deleting/dialog state never carries
// one person's record into another's session.
const Immunizations = () => {
  const { activeUserId } = useActiveUser();
  return <ImmunizationsPage key={activeUserId ?? ''} />;
};

export default Immunizations;
