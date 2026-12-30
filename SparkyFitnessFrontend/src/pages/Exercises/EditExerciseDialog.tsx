// pages/Exercises/EditExerciseDialog.tsx
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import ExerciseDistanceUnitField from './ExerciseDistanceUnitField';
import ExerciseLoadConventionField from './ExerciseLoadConventionField';
import BodyweightPercentageField from './BodyweightPercentageField';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { XCircle } from 'lucide-react';
import {
  EXERCISE_CATEGORIES,
  EXERCISE_MODALITY_OPTIONS,
  exerciseCategorySelectValue,
} from '@/constants/exercises';
import { useEditExerciseForm } from '@/hooks/Exercises/useEditExerciseForm';
import {
  isExerciseModality,
  CANONICAL_MUSCLES,
  CANONICAL_EQUIPMENT,
  isCanonicalMuscle,
  isCanonicalEquipment,
  resolveCanonicalOrCustomMuscle,
  resolveCanonicalOrCustomEquipment,
} from '@workspace/shared';
import { resolveExerciseImageSrc } from '@/utils/exercises';
import { HealthActivityTypeSelect } from '@/components/HealthActivityTypeSelect';
import { TagInput } from '@/components/ui/TagInput';
import { ExerciseEquipmentLinkField } from '@/pages/Exercises/ExerciseEquipmentLinkField';
import { localizeMuscle, localizeEquipment } from '@/utils/exerciseTaxonomy';
import { usePreferences } from '@/contexts/PreferencesContext';
import { kcalFromEnergyInput, shownEnergyInput } from '@/utils/energyInput';

interface EditExerciseDialogProps {
  form: ReturnType<typeof useEditExerciseForm>;
}

export default function EditExerciseDialog({ form }: EditExerciseDialogProps) {
  const { t } = useTranslation();
  const { energyUnit, getEnergyUnitString } = usePreferences();
  const isDuplicate = form.dialogMode === 'duplicate';

  return (
    <Dialog
      open={form.isEditDialogOpen}
      onOpenChange={form.setIsEditDialogOpen}
    >
      <DialogContent className="sm:max-w-[740px] max-h-[88vh] flex flex-col overflow-hidden p-0 gap-0">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-4 border-b border-border/60">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {t('pageHeader.eyebrows.exercises', 'Training Library')}
          </p>
          <DialogTitle className="text-xl font-bold tracking-tight">
            {isDuplicate
              ? t(
                  'exercise.databaseManager.duplicateExerciseDialogTitle',
                  'Duplicate Exercise'
                )
              : t(
                  'exercise.databaseManager.editExerciseDialogTitle',
                  'Edit Exercise'
                )}
          </DialogTitle>
          <DialogDescription>
            {isDuplicate
              ? t(
                  'exercise.databaseManager.duplicateExerciseDialogDescription',
                  'Save a copy as your own exercise. The original is not changed.'
                )
              : t(
                  'exercise.databaseManager.editExerciseDialogDescription',
                  'Edit the details of the selected exercise.'
                )}
          </DialogDescription>
        </DialogHeader>

        {form.selectedExercise && (
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Section 1: Basics */}
            <div className="rounded-2xl border border-border/65 bg-muted/20 p-4 sm:p-5 space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {t('exercise.addExerciseDialog.basicsSection', 'Basics')}
              </p>

              <div className="space-y-1.5">
                <Label
                  htmlFor="edit-name"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  {t('exercise.addExerciseDialog.nameLabel', 'Name')}
                </Label>
                <Input
                  id="edit-name"
                  value={form.editExerciseName}
                  onChange={(e) => form.setEditExerciseName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="edit-category"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {t('exercise.addExerciseDialog.categoryLabel', 'Category')}
                  </Label>
                  <Select
                    onValueChange={form.setEditExerciseCategory}
                    value={exerciseCategorySelectValue(
                      form.editExerciseCategory
                    )}
                  >
                    <SelectTrigger id="edit-category">
                      <SelectValue
                        placeholder={t(
                          'exercise.addExerciseDialog.selectCategoryPlaceholder',
                          'Select a category'
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {EXERCISE_CATEGORIES.map(
                        ({ value, labelKey, defaultLabel }) => (
                          <SelectItem key={value} value={value}>
                            {t(labelKey, defaultLabel)}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="edit-modality"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {t(
                      'exercise.addExerciseDialog.modalityLabel',
                      'Tracking type'
                    )}
                  </Label>
                  <Select
                    value={form.editExerciseModality}
                    onValueChange={(v) => {
                      if (isExerciseModality(v))
                        form.setEditExerciseModality(v);
                    }}
                  >
                    <SelectTrigger id="edit-modality">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EXERCISE_MODALITY_OPTIONS.map(
                        ({ value, labelKey, defaultLabel }) => (
                          <SelectItem key={value} value={value}>
                            {t(labelKey, defaultLabel)}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="edit-calories"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {t(
                      'exercise.addExerciseDialog.caloriesPerHourWithUnit',
                      'Calories/Hour ({{unit}})',
                      { unit: getEnergyUnitString(energyUnit) }
                    )}
                  </Label>
                  <Input
                    id="edit-calories"
                    type="number"
                    value={shownEnergyInput(
                      form.editExerciseCalories,
                      energyUnit
                    ).toString()}
                    onChange={(e) =>
                      form.setEditExerciseCalories(
                        Number(
                          kcalFromEnergyInput(
                            e.target.value === '' ? '' : Number(e.target.value),
                            energyUnit
                          )
                        )
                      )
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="edit-health-activity-type"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {t(
                      'exercise.addExerciseDialog.healthActivityTypeLabel',
                      'Health activity type'
                    )}
                  </Label>
                  <HealthActivityTypeSelect
                    id="edit-health-activity-type"
                    value={form.editExerciseHealthActivityType}
                    onChange={form.setEditExerciseHealthActivityType}
                    exercise={{
                      name: form.editExerciseName,
                      category: form.editExerciseCategory,
                      modality: form.editExerciseModality,
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t(
                      'exercise.addExerciseDialog.healthActivityTypeHint',
                      'Used when the mobile app writes your workouts to Apple Health or Health Connect.'
                    )}
                  </p>
                </div>
              </div>

              <ExerciseLoadConventionField
                id="edit-load-convention"
                modality={form.editExerciseModality}
                value={form.editExerciseLoadConvention}
                onChange={form.setEditExerciseLoadConvention}
              />
              <ExerciseDistanceUnitField
                id="edit-distance-unit"
                modality={form.editExerciseModality}
                value={form.editExerciseDistanceUnit}
                onChange={form.setEditExerciseDistanceUnit}
              />
              <BodyweightPercentageField
                id="edit-bodyweight-percentage"
                modality={form.editExerciseModality}
                value={form.editExerciseBodyweightPercentage}
                onChange={form.setEditExerciseBodyweightPercentage}
                layout="stacked"
              />

              <div className="space-y-1.5">
                <Label
                  htmlFor="edit-description"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  {t(
                    'exercise.addExerciseDialog.descriptionLabel',
                    'Description'
                  )}
                </Label>
                <Textarea
                  id="edit-description"
                  className="min-h-[72px] resize-none"
                  value={form.editExerciseDescription}
                  onChange={(e) =>
                    form.setEditExerciseDescription(e.target.value)
                  }
                />
              </div>
            </div>

            {/* Section 2: Mechanics & Muscles */}
            <div className="rounded-2xl border border-border/65 bg-muted/20 p-4 sm:p-5 space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {t(
                  'exercise.addExerciseDialog.mechanicsSection',
                  'Mechanics & Muscles'
                )}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="edit-level"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {t('exercise.addExerciseDialog.levelLabel', 'Level')}
                  </Label>
                  <Select
                    onValueChange={form.setEditExerciseLevel}
                    defaultValue={form.editExerciseLevel}
                  >
                    <SelectTrigger id="edit-level">
                      <SelectValue
                        placeholder={t(
                          'exercise.addExerciseDialog.selectLevelPlaceholder',
                          'Select level'
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">
                        {t(
                          'exercise.addExerciseDialog.levelBeginner',
                          'Beginner'
                        )}
                      </SelectItem>
                      <SelectItem value="intermediate">
                        {t(
                          'exercise.addExerciseDialog.levelIntermediate',
                          'Intermediate'
                        )}
                      </SelectItem>
                      <SelectItem value="expert">
                        {t('exercise.addExerciseDialog.levelExpert', 'Expert')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="edit-force"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {t('exercise.addExerciseDialog.forceLabel', 'Force')}
                  </Label>
                  <Select
                    onValueChange={form.setEditExerciseForce}
                    defaultValue={form.editExerciseForce}
                  >
                    <SelectTrigger id="edit-force">
                      <SelectValue
                        placeholder={t(
                          'exercise.addExerciseDialog.selectForcePlaceholder',
                          'Select force'
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pull">
                        {t('exercise.addExerciseDialog.forcePull', 'Pull')}
                      </SelectItem>
                      <SelectItem value="push">
                        {t('exercise.addExerciseDialog.forcePush', 'Push')}
                      </SelectItem>
                      <SelectItem value="static">
                        {t('exercise.addExerciseDialog.forceStatic', 'Static')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="edit-mechanic"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {t('exercise.addExerciseDialog.mechanicLabel', 'Mechanic')}
                  </Label>
                  <Select
                    onValueChange={form.setEditExerciseMechanic}
                    defaultValue={form.editExerciseMechanic}
                  >
                    <SelectTrigger id="edit-mechanic">
                      <SelectValue
                        placeholder={t(
                          'exercise.addExerciseDialog.selectMechanicPlaceholder',
                          'Select mechanic'
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="isolation">
                        {t(
                          'exercise.addExerciseDialog.mechanicIsolation',
                          'Isolation'
                        )}
                      </SelectItem>
                      <SelectItem value="compound">
                        {t(
                          'exercise.addExerciseDialog.mechanicCompound',
                          'Compound'
                        )}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="edit-equipment"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  {t('exercise.addExerciseDialog.equipmentLabel', 'Equipment')}
                </Label>
                <TagInput
                  id="edit-equipment"
                  value={form.editExerciseEquipment}
                  onChange={form.setEditExerciseEquipment}
                  suggestions={CANONICAL_EQUIPMENT}
                  resolveValue={resolveCanonicalOrCustomEquipment}
                  getLabel={(eq) => localizeEquipment(t, eq)}
                  isCanonical={isCanonicalEquipment}
                />
              </div>

              <ExerciseEquipmentLinkField
                id="edit-equipment-link"
                value={form.equipmentLink.choice}
                onChange={form.equipmentLink.setChoice}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="edit-primary-muscles"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {t(
                      'exercise.addExerciseDialog.primaryMusclesLabel',
                      'Primary Muscles'
                    )}
                  </Label>
                  <TagInput
                    id="edit-primary-muscles"
                    value={form.editExercisePrimaryMuscles}
                    onChange={form.setEditExercisePrimaryMuscles}
                    suggestions={CANONICAL_MUSCLES}
                    resolveValue={resolveCanonicalOrCustomMuscle}
                    getLabel={(m) => localizeMuscle(t, m)}
                    isCanonical={isCanonicalMuscle}
                    showBodyMapHint
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="edit-secondary-muscles"
                    className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                  >
                    {t(
                      'exercise.addExerciseDialog.secondaryMusclesLabel',
                      'Secondary Muscles'
                    )}
                  </Label>
                  <TagInput
                    id="edit-secondary-muscles"
                    value={form.editExerciseSecondaryMuscles}
                    onChange={form.setEditExerciseSecondaryMuscles}
                    suggestions={CANONICAL_MUSCLES}
                    resolveValue={resolveCanonicalOrCustomMuscle}
                    getLabel={(m) => localizeMuscle(t, m)}
                    isCanonical={isCanonicalMuscle}
                    showBodyMapHint
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Instructions & Media */}
            <div className="rounded-2xl border border-border/65 bg-muted/20 p-4 sm:p-5 space-y-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                {t(
                  'exercise.addExerciseDialog.mediaSection',
                  'Instructions & Media'
                )}
              </p>

              <div className="space-y-1.5">
                <Label
                  htmlFor="edit-instructions"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  {t(
                    'exercise.addExerciseDialog.instructionsLabel',
                    'Instructions (one per line)'
                  )}
                </Label>
                <Textarea
                  id="edit-instructions"
                  className="min-h-[96px]"
                  value={form.editExerciseInstructions.join('\n')}
                  onChange={(e) =>
                    form.setEditExerciseInstructions(
                      e.target.value.split('\n').map((s) => s.trim())
                    )
                  }
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="edit-images"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  {t('exercise.addExerciseDialog.imagesLabel', 'Images')}
                </Label>
                <Input
                  id="edit-images"
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) =>
                    e.target.files && form.handleImageFileChange(e.target.files)
                  }
                />
                {(form.editExerciseImages.length > 0 ||
                  form.newExerciseImageUrls.length > 0) && (
                  <div className="pt-1 flex flex-wrap gap-2.5">
                    {form.editExerciseImages.map((url, index) => (
                      <div
                        key={`existing-${index}`}
                        draggable
                        onDragStart={() => form.setDraggedImageIndex(index)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          form.handleDrop(index, false);
                        }}
                        className="relative w-24 h-24 cursor-grab"
                      >
                        <img
                          src={resolveExerciseImageSrc(url)}
                          alt={t(
                            'exercises.editExerciseDialog.existing',
                            'existing {{index}}',
                            { index }
                          )}
                          className="w-full h-full object-cover rounded-xl border border-border/60"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                          onClick={() => form.removeExistingImage(index)}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    {form.newExerciseImageUrls.map((url, index) => (
                      <div
                        key={`new-${index}`}
                        draggable
                        onDragStart={() =>
                          form.setDraggedImageIndex(
                            form.editExerciseImages.length + index
                          )
                        }
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          form.handleDrop(
                            form.editExerciseImages.length + index,
                            true
                          );
                        }}
                        className="relative w-24 h-24 cursor-grab"
                      >
                        <img
                          src={url}
                          alt={t(
                            'exercises.editExerciseDialog.preview',
                            'preview {{index}}',
                            { index }
                          )}
                          className="w-full h-full object-cover rounded-xl border border-border/60"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                          onClick={() => form.removeNewImage(index)}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="shrink-0 flex justify-end gap-2 border-t border-border/60 bg-card/95 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => form.setIsEditDialogOpen(false)}
          >
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button
            className="rounded-full px-5"
            onClick={form.handleEditExercise}
            disabled={form.isSubmitting}
          >
            {isDuplicate
              ? t('exercise.databaseManager.saveCopy', 'Save Copy')
              : t('common.saveChanges', 'Save Changes')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
