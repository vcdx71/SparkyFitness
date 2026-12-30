// pages/Exercises/AddCustomExerciseForm.tsx
import { useTranslation } from 'react-i18next';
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
import type { useAddCustomExerciseForm } from '@/hooks/Exercises/useAddCustomExerciseForm';
import {
  EXERCISE_CATEGORIES,
  EXERCISE_MODALITY_OPTIONS,
} from '@/constants/exercises';
import {
  isExerciseModality,
  CANONICAL_MUSCLES,
  CANONICAL_EQUIPMENT,
  isCanonicalMuscle,
  isCanonicalEquipment,
  resolveCanonicalOrCustomMuscle,
  resolveCanonicalOrCustomEquipment,
} from '@workspace/shared';
import { HealthActivityTypeSelect } from '@/components/HealthActivityTypeSelect';
import { TagInput } from '@/components/ui/TagInput';
import { ExerciseEquipmentLinkField } from '@/pages/Exercises/ExerciseEquipmentLinkField';
import { localizeMuscle, localizeEquipment } from '@/utils/exerciseTaxonomy';
import { usePreferences } from '@/contexts/PreferencesContext';
import { kcalFromEnergyInput, shownEnergyInput } from '@/utils/energyInput';

interface AddCustomExerciseFormProps {
  form: ReturnType<typeof useAddCustomExerciseForm>;
}

export default function AddCustomExerciseForm({
  form,
}: AddCustomExerciseFormProps) {
  const { t } = useTranslation();
  const { energyUnit, getEnergyUnitString } = usePreferences();
  const {
    newExerciseName,
    setNewExerciseName,
    newExerciseCategory,
    setNewExerciseCategory,
    newExerciseModality,
    setNewExerciseModality,
    newExerciseHealthActivityType,
    setNewExerciseHealthActivityType,
    newExerciseLoadConvention,
    setNewExerciseLoadConvention,
    newExerciseDistanceUnit,
    setNewExerciseDistanceUnit,
    newExerciseBodyweightPercentage,
    setNewExerciseBodyweightPercentage,
    newExerciseCalories,
    manualCaloriesPerHour,
    setManualCaloriesPerHour,
    newExerciseDescription,
    setNewExerciseDescription,
    newExerciseSource,
    setNewExerciseSource,
    newExerciseForce,
    setNewExerciseForce,
    newExerciseLevel,
    setNewExerciseLevel,
    newExerciseMechanic,
    setNewExerciseMechanic,
    newExerciseEquipment,
    setNewExerciseEquipment,
    newExercisePrimaryMuscles,
    setNewExercisePrimaryMuscles,
    newExerciseSecondaryMuscles,
    setNewExerciseSecondaryMuscles,
    newExerciseInstructions,
    setNewExerciseInstructions,
    newExerciseImageUrls,
    handleAddCustomExercise,
    isSubmitting,
    handleImageChange,
    handleRemoveImage,
    handleDragStart,
    handleDragOver,
    handleDrop,
  } = form;

  return (
    <div className="space-y-5 mt-3">
      {/* Section 1: Basics */}
      <div className="rounded-2xl border border-border/65 bg-muted/20 p-4 sm:p-5 space-y-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          {t('exercise.addExerciseDialog.basicsSection', 'Basics')}
        </p>

        <div className="space-y-1.5">
          <Label
            htmlFor="name"
            className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
          >
            {t('exercise.addExerciseDialog.nameLabel', 'Name')}
          </Label>
          <Input
            id="name"
            value={newExerciseName}
            onChange={(e) => setNewExerciseName(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="category"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t('exercise.addExerciseDialog.categoryLabel', 'Category')}
            </Label>
            <Select
              onValueChange={setNewExerciseCategory}
              defaultValue={newExerciseCategory}
            >
              <SelectTrigger id="category">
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
              htmlFor="modality"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t('exercise.addExerciseDialog.modalityLabel', 'Tracking type')}
            </Label>
            <Select
              value={newExerciseModality}
              onValueChange={(v) => {
                if (isExerciseModality(v)) setNewExerciseModality(v);
              }}
            >
              <SelectTrigger id="modality">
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
              htmlFor="calories"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t(
                'exercise.addExerciseDialog.caloriesPerHourWithUnit',
                'Calories/Hour ({{unit}})',
                { unit: getEnergyUnitString(energyUnit) }
              )}
            </Label>
            <Input
              id="calories"
              type="number"
              value={shownEnergyInput(
                manualCaloriesPerHour !== undefined
                  ? manualCaloriesPerHour
                  : newExerciseCalories,
                energyUnit
              ).toString()}
              onChange={(e) => {
                const raw = e.target.value;
                setManualCaloriesPerHour(
                  raw === ''
                    ? undefined
                    : Number(kcalFromEnergyInput(Number(raw), energyUnit))
                );
              }}
              placeholder={t(
                'exercises.addCustomExerciseForm.calculated300',
                'Calculated: 300'
              )}
            />
            <p className="text-xs text-muted-foreground">
              {t(
                'exercise.addExerciseDialog.caloriesPerHourHintWithUnit',
                'Leave blank to use system calculated calories per hour ({{newExerciseCalories}} {{unit}}/hour).',
                {
                  newExerciseCalories: shownEnergyInput(
                    newExerciseCalories,
                    energyUnit
                  ),
                  unit: getEnergyUnitString(energyUnit),
                }
              )}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="health-activity-type"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t(
                'exercise.addExerciseDialog.healthActivityTypeLabel',
                'Health activity type'
              )}
            </Label>
            <HealthActivityTypeSelect
              id="health-activity-type"
              value={newExerciseHealthActivityType}
              onChange={setNewExerciseHealthActivityType}
              exercise={{
                name: newExerciseName,
                category: newExerciseCategory,
                modality: newExerciseModality,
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
          id="load-convention"
          modality={newExerciseModality}
          value={newExerciseLoadConvention}
          onChange={setNewExerciseLoadConvention}
        />
        <ExerciseDistanceUnitField
          id="distance-unit"
          modality={newExerciseModality}
          value={newExerciseDistanceUnit}
          onChange={setNewExerciseDistanceUnit}
        />
        <BodyweightPercentageField
          id="bodyweight-percentage"
          modality={newExerciseModality}
          value={newExerciseBodyweightPercentage}
          onChange={setNewExerciseBodyweightPercentage}
          layout="stacked"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="description"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t('exercise.addExerciseDialog.descriptionLabel', 'Description')}
            </Label>
            <Textarea
              id="description"
              className="min-h-[72px] resize-none"
              value={newExerciseDescription}
              onChange={(e) => setNewExerciseDescription(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="source"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t('exercise.addExerciseDialog.sourceLabel', 'Source')}
            </Label>
            <Input
              id="source"
              value={newExerciseSource}
              onChange={(e) => setNewExerciseSource(e.target.value)}
            />
          </div>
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
              htmlFor="force"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t('exercise.addExerciseDialog.forceLabel', 'Force')}
            </Label>
            <Select
              onValueChange={setNewExerciseForce}
              defaultValue={newExerciseForce}
            >
              <SelectTrigger id="force">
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
              htmlFor="level"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t('exercise.addExerciseDialog.levelLabel', 'Level')}
            </Label>
            <Select
              onValueChange={setNewExerciseLevel}
              defaultValue={newExerciseLevel}
            >
              <SelectTrigger id="level">
                <SelectValue
                  placeholder={t(
                    'exercise.addExerciseDialog.selectLevelPlaceholder',
                    'Select level'
                  )}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">
                  {t('exercise.addExerciseDialog.levelBeginner', 'Beginner')}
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
              htmlFor="mechanic"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t('exercise.addExerciseDialog.mechanicLabel', 'Mechanic')}
            </Label>
            <Select
              onValueChange={setNewExerciseMechanic}
              defaultValue={newExerciseMechanic}
            >
              <SelectTrigger id="mechanic">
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
                  {t('exercise.addExerciseDialog.mechanicCompound', 'Compound')}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="equipment"
            className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
          >
            {t('exercise.addExerciseDialog.equipmentLabel', 'Equipment')}
          </Label>
          <TagInput
            id="equipment"
            value={newExerciseEquipment}
            onChange={setNewExerciseEquipment}
            suggestions={CANONICAL_EQUIPMENT}
            resolveValue={resolveCanonicalOrCustomEquipment}
            getLabel={(eq) => localizeEquipment(t, eq)}
            isCanonical={isCanonicalEquipment}
          />
        </div>

        <ExerciseEquipmentLinkField
          id="equipment-link"
          value={form.equipmentLink.choice}
          onChange={form.equipmentLink.setChoice}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="primaryMuscles"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t(
                'exercise.addExerciseDialog.primaryMusclesLabel',
                'Primary Muscles'
              )}
            </Label>
            <TagInput
              id="primaryMuscles"
              value={newExercisePrimaryMuscles}
              onChange={setNewExercisePrimaryMuscles}
              suggestions={CANONICAL_MUSCLES}
              resolveValue={resolveCanonicalOrCustomMuscle}
              getLabel={(m) => localizeMuscle(t, m)}
              isCanonical={isCanonicalMuscle}
              showBodyMapHint
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="secondaryMuscles"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
            >
              {t(
                'exercise.addExerciseDialog.secondaryMusclesLabel',
                'Secondary Muscles'
              )}
            </Label>
            <TagInput
              id="secondaryMuscles"
              value={newExerciseSecondaryMuscles}
              onChange={setNewExerciseSecondaryMuscles}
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
          {t('exercise.addExerciseDialog.mediaSection', 'Instructions & Media')}
        </p>

        <div className="space-y-1.5">
          <Label
            htmlFor="instructions"
            className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
          >
            {t(
              'exercise.addExerciseDialog.instructionsLabel',
              'Instructions (one per line)'
            )}
          </Label>
          <Textarea
            id="instructions"
            className="min-h-[92px]"
            value={newExerciseInstructions}
            onChange={(e) => setNewExerciseInstructions(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="images"
            className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground"
          >
            {t('exercise.addExerciseDialog.imagesLabel', 'Images')}
          </Label>
          <Input
            id="images"
            type="file"
            multiple
            accept="image/*"
            onChange={handleImageChange}
          />
          {newExerciseImageUrls.length > 0 && (
            <div className="pt-1 flex flex-wrap gap-2.5">
              {newExerciseImageUrls.map((url, index) => (
                <div
                  key={index}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, index)}
                  className="relative w-24 h-24 cursor-grab"
                >
                  <img
                    src={url}
                    alt={t(
                      'exercises.addCustomExerciseForm.preview',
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
                    onClick={() => handleRemoveImage(index)}
                  >
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end border-t border-border/60 pt-4">
        <Button
          className="rounded-full px-5"
          onClick={handleAddCustomExercise}
          disabled={isSubmitting}
        >
          {t('exercise.addExerciseDialog.addButton', 'Add Exercise')}
        </Button>
      </div>
    </div>
  );
}
