import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import type { WorkoutPreset } from '@/types/workout';
import AddExerciseDialog from './AddExerciseDialog';
import { Plus } from 'lucide-react';
import { usePreferences } from '@/contexts/PreferencesContext';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import { SortableExerciseItem } from './SortableExerciseItem';
import { useWorkoutPresetForm } from '@/hooks/Exercises/useWorkoutPresetForm';
import {
  useCancelGymMachineListReads,
  useGymMachines,
} from '@/hooks/GymMachines/useGymMachines';
import { buildExerciseReplaceContext } from '@/utils/exerciseAlternatives';

interface WorkoutPresetFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    preset: Omit<WorkoutPreset, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  ) => void;
  initialPreset?: WorkoutPreset | null;
}

const WorkoutPresetForm: React.FC<WorkoutPresetFormProps> = ({
  isOpen,
  onClose,
  onSave,
  initialPreset,
}) => {
  const { t } = useTranslation();
  const { weightUnit } = usePreferences();

  const {
    name,
    description,
    isPublic,
    workoutFormat,
    timeCapSeconds,
    exercises,
    isAddExerciseDialogOpen,
    sensors,
    setName,
    setDescription,
    setIsPublic,
    setWorkoutFormat,
    setTimeCapSeconds,
    setIsAddExerciseDialogOpen,
    handleAddExercise,
    handleOpenAddExercise,
    handleOpenReplaceExercise,
    replaceTargetIndex,
    handleRemoveExercise,
    handleDuplicateExercise,
    handleSetChange,
    handleExerciseFieldChange,
    handleAddSet,
    handleDuplicateSet,
    handleRemoveSet,
    handleReorderSets, // <--- Destructured here
    handleDragEnd,
    handleSubmit,
  } = useWorkoutPresetForm({ onSave, initialPreset });
  // Machines to pick from per exercise (#3990). The list is read again when
  // the form opens; only that fresh read may tell a deleted machine from one
  // this browser has not seen yet.
  const cancelMachineListReads = useCancelGymMachineListReads();
  const machinesQuery = useGymMachines({ enabled: isOpen });
  const { refetch: refetchMachines } = machinesQuery;
  const [freshMachinesAt, setFreshMachinesAt] = useState<number | null>(null);
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const confirmMachines = async () => {
      // Cancel a read already in flight first: with nothing cached yet,
      // refetch would join that read instead of starting a new one, and its
      // answer could predate the opening. The confirmation must come from a
      // read started after the form opened.
      await cancelMachineListReads();
      const result = await refetchMachines();
      if (active && result.isSuccess) setFreshMachinesAt(result.dataUpdatedAt);
    };
    void confirmMachines();
    return () => {
      active = false;
    };
  }, [isOpen, cancelMachineListReads, refetchMachines]);
  const machines = machinesQuery.data;
  const machinesConfirmed =
    isOpen &&
    !machinesQuery.isFetching &&
    freshMachinesAt != null &&
    // The opening read, or a later successful one in the same session.
    machinesQuery.isSuccess &&
    machinesQuery.dataUpdatedAt >= freshMachinesAt;

  const replaceCandidates = exercises.map((exercise) => ({
    exerciseId: exercise.exercise_id,
    exerciseName: exercise.exercise_name,
  }));
  const replaceForTarget =
    replaceTargetIndex === null
      ? undefined
      : buildExerciseReplaceContext(
          replaceCandidates[replaceTargetIndex],
          replaceCandidates
        );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        requireConfirmation
        className="max-w-[95vw] sm:max-w-[1200px] max-h-[90vh] overflow-y-auto"
      >
        <DialogHeader className="pb-2 border-b border-border/60">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {t('workoutPresetForm.eyebrow', 'Workout Preset')}
          </p>
          <DialogTitle className="text-xl font-bold tracking-tight">
            {initialPreset
              ? t('workoutPresetForm.editTitle', 'Edit Workout Preset')
              : t('workoutPresetForm.createTitle', 'Create Workout Preset')}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-6 py-2">
          <div className="rounded-2xl border border-border/75 bg-muted/20 p-4 sm:p-5 grid gap-4">
            <div className="flex flex-col md:flex-row md:items-end gap-4">
              <div className="flex-1 space-y-1.5">
                <Label
                  htmlFor="name"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  {t('workoutPresetForm.nameLabel', 'Preset Name')}
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="flex items-center gap-2.5 h-10 px-3.5 rounded-xl border border-border/70 bg-card/80">
                <Switch
                  id="isPublic"
                  checked={isPublic}
                  onCheckedChange={setIsPublic}
                />
                <Label
                  htmlFor="isPublic"
                  className="text-xs font-semibold cursor-pointer"
                >
                  {t('workoutPresetForm.shareWithPublicLabel', 'Public Preset')}
                </Label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="workoutFormat"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  {t('workoutPresetForm.formatLabel', 'Workout Format')}
                </Label>
                <select
                  id="workoutFormat"
                  value={workoutFormat}
                  onChange={(e) =>
                    setWorkoutFormat(e.target.value as typeof workoutFormat)
                  }
                  className="w-full h-10 rounded-xl border border-input bg-background/80 px-3 py-1.5 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background"
                >
                  <option value="standard">
                    {t('workoutPresetForm.formatStandard', 'Standard')}
                  </option>
                  <option value="interval">
                    {t('workoutPresetForm.formatInterval', 'Interval / HIIT')}
                  </option>
                  <option value="tabata">
                    {t('workoutPresetForm.formatTabata', 'Tabata')}
                  </option>
                  <option value="emom">
                    {t('workoutPresetForm.formatEmom', 'EMOM')}
                  </option>
                  <option value="amrap">
                    {t('workoutPresetForm.formatAmrap', 'AMRAP')}
                  </option>
                  <option value="for_time">
                    {t('workoutPresetForm.formatForTime', 'For Time')}
                  </option>
                </select>
              </div>

              {(workoutFormat === 'amrap' ||
                workoutFormat === 'for_time' ||
                workoutFormat === 'emom') && (
                <div className="space-y-1.5">
                  <Label
                    htmlFor="timeCap"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {t('workoutPresetForm.timeCapLabel', 'Time Cap (minutes)')}
                  </Label>
                  <Input
                    id="timeCap"
                    type="number"
                    min="1"
                    placeholder="e.g. 20"
                    value={
                      timeCapSeconds != null
                        ? Math.floor(timeCapSeconds / 60)
                        : ''
                    }
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setTimeCapSeconds(
                        !isNaN(val) && val > 0 ? val * 60 : null
                      );
                    }}
                  />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="description"
                className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
              >
                {t('workoutPresetForm.descriptionLabel', 'Description')}
              </Label>
              <Textarea
                id="description"
                className="resize-none min-h-[72px]"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-3.5">
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-bold tracking-tight">
                  {t('workoutPresetForm.exercisesLabel', 'Exercises')}
                </h3>
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-2 text-[11px] font-semibold tabular-nums text-muted-foreground">
                  {exercises.length}
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                className="rounded-full px-3.5"
                onClick={handleOpenAddExercise}
              >
                <Plus className="h-4 w-4 mr-1.5" />
                {t('workoutPresetForm.addExerciseButton', 'Add Exercise')}
              </Button>
            </div>

            <AddExerciseDialog
              open={isAddExerciseDialogOpen}
              onOpenChange={setIsAddExerciseDialogOpen}
              onExerciseAdded={handleAddExercise}
              mode="preset"
              replaceFor={replaceForTarget}
            />

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={exercises
                  .map((ex) => {
                    const safeEx = ex as {
                      _dndId?: string;
                      id?: string | number;
                    };
                    return safeEx._dndId || safeEx.id?.toString() || '';
                  })
                  .filter(Boolean)}
              >
                <div className="space-y-4">
                  {exercises.map((ex, exerciseIndex) => {
                    const safeEx = ex as {
                      _dndId?: string;
                      id?: string | number;
                    };
                    const dndId = safeEx._dndId || safeEx.id?.toString();

                    return (
                      <SortableExerciseItem
                        key={dndId}
                        ex={ex}
                        exerciseIndex={exerciseIndex}
                        weightUnit={weightUnit}
                        onRemoveExercise={handleRemoveExercise}
                        onReplaceExercise={handleOpenReplaceExercise}
                        onDuplicateExercise={handleDuplicateExercise}
                        onSetChange={handleSetChange}
                        onDuplicateSet={handleDuplicateSet}
                        onRemoveSet={handleRemoveSet}
                        onAddSet={handleAddSet}
                        onReorderSets={handleReorderSets}
                        onExerciseFieldChange={handleExerciseFieldChange}
                        machines={machines}
                        machinesConfirmed={machinesConfirmed}
                        simplified
                      />
                    );
                  })}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </div>

        <DialogFooter className="border-t border-border/60 pt-4 gap-2">
          <Button variant="outline" className="rounded-full" onClick={onClose}>
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button className="rounded-full px-5" onClick={handleSubmit}>
            {initialPreset
              ? t('common.saveChanges', 'Save Changes')
              : t('workoutPresetForm.createPresetButton', 'Create Preset')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WorkoutPresetForm;
