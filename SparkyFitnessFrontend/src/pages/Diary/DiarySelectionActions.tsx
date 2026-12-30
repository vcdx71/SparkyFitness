import { useTranslation } from 'react-i18next';
import {
  useDiarySelectionActions,
  type SelectionProps,
} from '@/hooks/Diary/useDiarySelectionActions';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import CopyFoodEntryDialog from './CopyFoodEntryDialog';

type DiarySelectionActionsProps = SelectionProps & {
  /**
   * When rendered inside an open modal (e.g., Overview meal dialog), keep the
   * action bar inside the dialog layer instead of fixed behind the backdrop.
   */
  inline?: boolean;
};

export default function DiarySelectionActions(
  props: DiarySelectionActionsProps
) {
  const { rows, busy, sourceDate, timeChoice, inline = false } = props;
  const { t } = useTranslation();
  const { action, setAction, selected, submit, remove, cancel, dialog } =
    useDiarySelectionActions(props);
  const disabled = busy || !rows.size;
  const first = selected[0];
  return (
    <>
      <div
        className={cn(
          'flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-border/80 bg-card/95 backdrop-blur-md px-3.5 py-2.5 shadow-xl',
          inline
            ? 'sticky bottom-0 z-20 mt-4 w-full justify-between'
            : 'fixed bottom-20 sm:bottom-5 left-1/2 z-40 w-max max-w-[95vw] -translate-x-1/2'
        )}
      >
        <span className="px-2 text-sm font-semibold tabular-nums" role="status">
          {t('diarySelection.count', {
            defaultValue: '{{count}} selected',
            count: rows.size,
          })}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            className="rounded-full"
            disabled={disabled}
            onClick={() => setAction('copy')}
          >
            {t('copyFoodEntryDialog.copyButton', 'Copy')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full"
            disabled={disabled}
            onClick={() => setAction('move')}
          >
            {t('diarySelection.move', 'Move')}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="rounded-full"
            disabled={disabled}
            onClick={() => setAction('delete')}
          >
            {t('common.delete', 'Delete')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="rounded-full"
            disabled={busy}
            onClick={cancel}
          >
            {t('common.cancel', 'Cancel')}
          </Button>
        </div>
      </div>
      {first && (action === 'copy' || action === 'move') && (
        <CopyFoodEntryDialog
          isOpen
          sourceDate={sourceDate}
          sourceMealTypeId={first.typeId}
          multipleSources={selected.some((row) => row.typeId !== first.typeId)}
          selectionAction={action}
          copyTimeChoice={timeChoice}
          onClose={() => setAction(null)}
          onCopy={(date, type, quick) =>
            void submit(date, type, quick === 'now')
          }
        />
      )}
      <Dialog
        open={action === 'delete'}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('diarySelection.deleteTitle', 'Delete selected entries?')}
            </DialogTitle>
            <DialogDescription>
              {t('diarySelection.deleteDescription', {
                defaultValue: '{{count}} selected. This cannot be undone.',
                count: rows.size,
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAction(null)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button
              variant="destructive"
              disabled={disabled}
              onClick={() => void remove()}
            >
              {t('common.delete', 'Delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {dialog}
    </>
  );
}
