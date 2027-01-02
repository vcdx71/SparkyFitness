import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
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
import { error } from '@/utils/logging';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useUpdateExerciseMutation } from '@/hooks/Exercises/useExercises';
import { Exercise } from '@/types/exercises';
import { HealthActivityTypeSelect } from '@/components/HealthActivityTypeSelect';
import { healthActivityTypeSelectValue } from '@/utils/healthActivityType';
import {
  EXERCISE_CATEGORIES,
  exerciseCategorySelectValue,
  EXERCISE_MODALITY_OPTIONS,
} from '@/constants/exercises';
import {
  isExerciseLoadConvention,
  isExerciseModality,
  loadConventionForModality,
  resolveExerciseModality,
  CANONICAL_MUSCLES,
  CANONICAL_EQUIPMENT,
  isCanonicalMuscle,
  isCanonicalEquipment,
  resolveCanonicalOrCustomMuscle,
  resolveCanonicalOrCustomEquipment,
} from '@workspace/shared';
import { resolveExerciseImageSrc } from '@/utils/exercises';
import ExerciseDistanceUnitField from '@/pages/Exercises/ExerciseDistanceUnitField';
import ExerciseLoadConventionField from '@/pages/Exercises/ExerciseLoadConventionField';
import BodyweightPercentageField from '@/pages/Exercises/BodyweightPercentageField';
import { TagInput } from '@/components/ui/TagInput';
import { ExerciseEquipmentLinkField } from '@/pages/Exercises/ExerciseEquipmentLinkField';
import { useExerciseEquipmentLinkChoice } from '@/hooks/ExerciseEquipmentLinks/useExerciseEquipmentLinks';
import { useSubmitGuard } from '@/hooks/useSubmitGuard';
import { localizeMuscle, localizeEquipment } from '@/utils/exerciseTaxonomy';

interface EditExerciseDatabaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exerciseToEdit: Exercise | null;
  onSaveSuccess: () => void;
  energyUnit: 'kcal' | 'kJ';
  convertEnergy: (
    value: number,
    fromUnit: 'kcal' | 'kJ',
    toUnit: 'kcal' | 'kJ'
  ) => number;
  getEnergyUnitString: (unit: 'kcal' | 'kJ') => string;
}

const EditExerciseDatabaseDialog: React.FC<EditExerciseDatabaseDialogProps> = ({
  open,
  onOpenChange,
  exerciseToEdit,
  onSaveSuccess,
  energyUnit,
  convertEnergy,
  getEnergyUnitString,
}) => {
  const { t } = useTranslation();
  const { loggingLevel } = usePreferences();
  const { mutateAsync: updateExercise } = useUpdateExerciseMutation();
  // The bar or plate-loaded machine the plate calculator loads for it.
  const equipmentLink = useExerciseEquipmentLinkChoice();

  // 1. Alle Hooks MÜSSEN am Anfang stehen
  const [prevId, setPrevId] = useState<string | undefined>(undefined);
  const [formData, setFormData] = useState<Partial<Exercise>>({});
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);

  // 2. Derived State Sync (statt useEffect und ohne Early Return davor)
  if (exerciseToEdit && exerciseToEdit.id !== prevId) {
    setPrevId(exerciseToEdit.id);
    equipmentLink.edit(exerciseToEdit.id);
    setFormData({
      name: exerciseToEdit.name || '',
      category: exerciseToEdit.category || '',
      modality: exerciseToEdit.modality,
      health_activity_type: healthActivityTypeSelectValue(
        exerciseToEdit.health_activity_type
      ),
      load_convention: exerciseToEdit.load_convention ?? 'total',
      distance_unit: exerciseToEdit.distance_unit ?? null,
      bodyweight_percentage: exerciseToEdit.bodyweight_percentage ?? 100,
      calories_per_hour: exerciseToEdit.calories_per_hour || 0,
      description: exerciseToEdit.description || '',
      level: exerciseToEdit.level?.toLowerCase() || '',
      force: exerciseToEdit.force?.toLowerCase() || '',
      mechanic: exerciseToEdit.mechanic?.toLowerCase() || '',
      equipment: Array.isArray(exerciseToEdit.equipment)
        ? exerciseToEdit.equipment
        : [],
      primary_muscles: Array.isArray(exerciseToEdit.primary_muscles)
        ? exerciseToEdit.primary_muscles
        : [],
      secondary_muscles: Array.isArray(exerciseToEdit.secondary_muscles)
        ? exerciseToEdit.secondary_muscles
        : [],
      instructions: Array.isArray(exerciseToEdit.instructions)
        ? exerciseToEdit.instructions
        : [],
      images: exerciseToEdit.images ? exerciseToEdit.images : [],
    });
    setImageFiles([]);
    setImageUrls([]);
  }

  const { isSubmitting, run: runSubmit } = useSubmitGuard();

  const handleSaveExerciseDatabaseEdit = () =>
    runSubmit(saveExerciseDatabaseEdit);

  const saveExerciseDatabaseEdit = async () => {
    if (!exerciseToEdit) return;

    try {
      const data = new FormData();

      // The volume counting the picker shows: per hand is not offered to a
      // bodyweight exercise, so a choice made before the tracking type changed
      // is not saved.
      const savedConvention = isExerciseLoadConvention(formData.load_convention)
        ? loadConventionForModality(
            formData.load_convention,
            resolveExerciseModality(formData.modality, formData.category)
          )
        : formData.load_convention;
      data.append(
        'exerciseData',
        JSON.stringify({
          ...formData,
          category: exerciseCategorySelectValue(formData.category),
          load_convention: savedConvention,
        })
      );
      imageFiles.forEach((file) => data.append('images', file));

      await updateExercise({ id: exerciseToEdit.id, payload: data });
      await equipmentLink.save(exerciseToEdit.id);
      onOpenChange(false);
      onSaveSuccess();
    } catch (err) {
      error(loggingLevel, 'Error updating exercise in database:', err);
    }
  };

  const handleFieldChange = (field: keyof Exercise, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[740px] max-h-[88vh] flex flex-col overflow-hidden p-0 gap-0">
        <DialogHeader className="shrink-0 px-6 pt-6 pb-4 border-b border-border/60">
          <DialogTitle className="text-xl font-bold tracking-tight">
            {t('exerciseCard.editExerciseInDatabase', 'Edit Exercise')}
          </DialogTitle>
          <DialogDescription>
            {t('exerciseCard.editExerciseDescription', 'Edit details below.')}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Section 1: Basics */}
          <div className="rounded-2xl border border-border/65 bg-muted/20 p-4 sm:p-5 space-y-4">
            <div className="space-y-1.5">
              <Label
                htmlFor="name"
                className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
              >
                {t('exerciseCard.name', 'Name')}
              </Label>
              <Input
                id="name"
                value={formData.name || ''}
                onChange={(e) => handleFieldChange('name', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  {t('exerciseCard.category', 'Category')}
                </Label>
                <Select
                  value={exerciseCategorySelectValue(formData.category)}
                  onValueChange={(val) => handleFieldChange('category', val)}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={t(
                        'exerciseCard.selectCategory',
                        'Select category'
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
                <Label className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  {t(
                    'exercise.addExerciseDialog.modalityLabel',
                    'Tracking type'
                  )}
                </Label>
                <Select
                  value={resolveExerciseModality(
                    formData.modality,
                    formData.category
                  )}
                  onValueChange={(val) => {
                    if (isExerciseModality(val))
                      handleFieldChange('modality', val);
                  }}
                >
                  <SelectTrigger>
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
                <Label className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  {t(
                    'exerciseCard.caloriesPerHour',
                    `Calories/Hour (${getEnergyUnitString(energyUnit)})`
                  )}
                </Label>
                <Input
                  type="number"
                  value={Math.round(
                    convertEnergy(
                      formData.calories_per_hour || 0,
                      'kcal',
                      energyUnit
                    )
                  )}
                  onChange={(e) =>
                    handleFieldChange(
                      'calories_per_hour',
                      convertEnergy(Number(e.target.value), energyUnit, 'kcal')
                    )
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="db-health-activity-type"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  {t(
                    'exercise.addExerciseDialog.healthActivityTypeLabel',
                    'Health activity type'
                  )}
                </Label>
                <HealthActivityTypeSelect
                  id="db-health-activity-type"
                  value={healthActivityTypeSelectValue(
                    formData.health_activity_type
                  )}
                  onChange={(val) =>
                    handleFieldChange('health_activity_type', val)
                  }
                  exercise={{
                    name: formData.name,
                    category: formData.category,
                    modality: formData.modality,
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
              id="diary-load-convention"
              modality={resolveExerciseModality(
                formData.modality,
                formData.category
              )}
              value={formData.load_convention ?? 'total'}
              onChange={(val) => handleFieldChange('load_convention', val)}
            />
            <ExerciseDistanceUnitField
              id="diary-distance-unit"
              modality={resolveExerciseModality(
                formData.modality,
                formData.category
              )}
              value={formData.distance_unit ?? null}
              onChange={(val) => handleFieldChange('distance_unit', val)}
            />
            <BodyweightPercentageField
              id="diary-bodyweight-percentage"
              modality={resolveExerciseModality(
                formData.modality,
                formData.category
              )}
              value={Number(formData.bodyweight_percentage ?? 100)}
              onChange={(val) =>
                handleFieldChange('bodyweight_percentage', val)
              }
              layout="stacked"
            />

            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                {t('exerciseCard.description', 'Description')}
              </Label>
              <Textarea
                className="min-h-[72px] resize-none"
                value={formData.description || ''}
                onChange={(e) =>
                  handleFieldChange('description', e.target.value)
                }
              />
            </div>
          </div>

          {/* Section 2: Mechanics & Muscles */}
          <div className="rounded-2xl border border-border/65 bg-muted/20 p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  {t('exerciseCard.level', 'Level')}
                </Label>
                <Select
                  value={formData.level || undefined}
                  onValueChange={(val) => handleFieldChange('level', val)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">
                      {t('exerciseCard.levelBeginner', 'Beginner')}
                    </SelectItem>
                    <SelectItem value="intermediate">
                      {t('exerciseCard.levelIntermediate', 'Intermediate')}
                    </SelectItem>
                    <SelectItem value="expert">
                      {t('exerciseCard.levelExpert', 'Expert')}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  {t('exerciseCard.force', 'Force')}
                </Label>
                <Select
                  value={formData.force || undefined}
                  onValueChange={(val) => handleFieldChange('force', val)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pull">
                      {t('exerciseCard.forcePull', 'Pull')}
                    </SelectItem>
                    <SelectItem value="push">
                      {t('exerciseCard.forcePush', 'Push')}
                    </SelectItem>
                    <SelectItem value="static">
                      {t('exerciseCard.forceStatic', 'Static')}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  {t('exerciseCard.mechanic', 'Mechanic')}
                </Label>
                <Select
                  value={formData.mechanic || undefined}
                  onValueChange={(val) => handleFieldChange('mechanic', val)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="isolation">
                      {t('exerciseCard.mechanicIsolation', 'Isolation')}
                    </SelectItem>
                    <SelectItem value="compound">
                      {t('exerciseCard.mechanicCompound', 'Compound')}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="db-equipment"
                className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
              >
                {t('exerciseCard.equipment', 'Equipment')}
              </Label>
              <TagInput
                id="db-equipment"
                value={formData.equipment || []}
                onChange={(tags) => handleFieldChange('equipment', tags)}
                suggestions={CANONICAL_EQUIPMENT}
                resolveValue={resolveCanonicalOrCustomEquipment}
                getLabel={(eq) => localizeEquipment(t, eq)}
                isCanonical={isCanonicalEquipment}
              />
            </div>

            <ExerciseEquipmentLinkField
              id="db-equipment-link"
              value={equipmentLink.choice}
              onChange={equipmentLink.setChoice}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="db-primary-muscles"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  {t('exerciseCard.primaryMuscles', 'Primary Muscles')}
                </Label>
                <TagInput
                  id="db-primary-muscles"
                  value={formData.primary_muscles || []}
                  onChange={(tags) =>
                    handleFieldChange('primary_muscles', tags)
                  }
                  suggestions={CANONICAL_MUSCLES}
                  resolveValue={resolveCanonicalOrCustomMuscle}
                  getLabel={(m) => localizeMuscle(t, m)}
                  isCanonical={isCanonicalMuscle}
                  showBodyMapHint
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="db-secondary-muscles"
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
                >
                  {t('exerciseCard.secondaryMuscles', 'Secondary Muscles')}
                </Label>
                <TagInput
                  id="db-secondary-muscles"
                  value={formData.secondary_muscles || []}
                  onChange={(tags) =>
                    handleFieldChange('secondary_muscles', tags)
                  }
                  suggestions={CANONICAL_MUSCLES}
                  resolveValue={resolveCanonicalOrCustomMuscle}
                  getLabel={(m) => localizeMuscle(t, m)}
                  isCanonical={isCanonicalMuscle}
                  showBodyMapHint
                />
              </div>
            </div>
          </div>

          {/* Section 3: Instructions & Images */}
          <div className="rounded-2xl border border-border/65 bg-muted/20 p-4 sm:p-5 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                {t('exerciseCard.instructions', 'Instructions')}
              </Label>
              <Textarea
                className="min-h-[96px]"
                value={(formData.instructions || []).join('\n')}
                onChange={(e) =>
                  handleFieldChange(
                    'instructions',
                    e.target.value.split('\n').map((s) => s.trim())
                  )
                }
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                {t('exerciseCard.images', 'Images')}
              </Label>
              <Input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files) {
                    const files = Array.from(e.target.files);
                    setImageFiles((prev) => [...prev, ...files]);
                    files.forEach((file) => {
                      const reader = new FileReader();
                      reader.onloadend = () =>
                        setImageUrls((prev) => [
                          ...prev,
                          reader.result as string,
                        ]);
                      reader.readAsDataURL(file);
                    });
                  }
                }}
              />
              {((formData.images && formData.images.length > 0) ||
                imageUrls.length > 0) && (
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {(formData.images || []).map((url, index) => (
                    <div
                      key={`existing-${index}`}
                      className="relative w-20 h-20"
                    >
                      <img
                        src={resolveExerciseImageSrc(url)}
                        className="w-full h-full object-cover rounded-xl border border-border/60"
                        alt=""
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-1.5 -right-1.5 h-6 w-6 rounded-full"
                        onClick={() =>
                          handleFieldChange(
                            'images',
                            formData.images?.filter((_, i) => i !== index)
                          )
                        }
                      >
                        <XCircle className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                  {imageUrls.map((url, index) => (
                    <div key={`new-${index}`} className="relative w-20 h-20">
                      <img
                        src={url}
                        className="w-full h-full object-cover rounded-xl border-2 border-primary"
                        alt=""
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-1.5 -right-1.5 h-6 w-6 rounded-full"
                        onClick={() => {
                          setImageFiles((prev) =>
                            prev.filter((_, i) => i !== index)
                          );
                          setImageUrls((prev) =>
                            prev.filter((_, i) => i !== index)
                          );
                        }}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 flex justify-end gap-2 border-t border-border/60 bg-card/95 px-6 py-4">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => onOpenChange(false)}
          >
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button
            className="rounded-full px-5"
            onClick={handleSaveExerciseDatabaseEdit}
            disabled={isSubmitting}
          >
            {t('exerciseCard.saveChanges', 'Save Changes')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditExerciseDatabaseDialog;
