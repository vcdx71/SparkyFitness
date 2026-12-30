import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Sparkles } from 'lucide-react';
import { SectionHeader } from '@/components/PageHeader';
import { useTranslation } from 'react-i18next';
import { usePreferences } from '@/contexts/PreferencesContext';
import { GoalPreset } from '@/types/goals';
import { toDisplayCarbs } from '@workspace/shared';

interface GoalPresetsSectionProps {
  handleCreatePresetClick: () => void;
  handleDeletePreset: (presetId: string) => void;
  handleEditPresetClick: (preset: GoalPreset) => void;
  goalPresets: GoalPreset[];
}

export const GoalPresetsSection = ({
  handleCreatePresetClick,
  handleDeletePreset,
  handleEditPresetClick,
  goalPresets,
}: GoalPresetsSectionProps) => {
  const { t } = useTranslation();
  const { energyUnit, convertEnergy, getEnergyUnitString, showNetCarbs } =
    usePreferences();

  return (
    <Card>
      <CardHeader className="pb-4">
        <SectionHeader
          icon={Sparkles}
          tone="amber"
          eyebrow={t('pageHeader.eyebrows.goals', 'Targets & Plans')}
          title={t('goals.goalsSettings.goalPresets', 'Goal Presets')}
          action={
            <Button
              size="sm"
              className="rounded-full px-3.5"
              onClick={handleCreatePresetClick}
            >
              <PlusCircle className="w-4 h-4 mr-1.5" />
              {t('goals.goalsSettings.createNewPreset', 'Create New Preset')}
            </Button>
          }
        />
      </CardHeader>
      <CardContent>
        {goalPresets.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border/70 py-6 text-center text-xs text-muted-foreground">
            {t(
              'goals.goalsSettings.noGoalPresets',
              'No goal presets defined yet. Create one to get started!'
            )}
          </p>
        ) : (
          <div className="space-y-2.5">
            {goalPresets.map((preset) => (
              <div
                key={preset.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-4 py-3 transition-colors hover:border-primary/35 hover:bg-muted/35"
              >
                <div className="min-w-0">
                  <h4 className="font-semibold text-sm text-foreground">
                    {preset.preset_name}
                  </h4>
                  <p className="text-xs text-muted-foreground tabular-nums mt-0.5">
                    {t('goals.goalsSettings.presetKcalMacros', {
                      calories: Math.round(
                        convertEnergy(preset.calories, 'kcal', energyUnit)
                      ),
                      protein: Math.round(preset.protein || 0),
                      carbs: Math.round(
                        toDisplayCarbs(
                          preset.carbs || 0,
                          preset.dietary_fiber || 0,
                          showNetCarbs ? 'excluding_fiber' : 'total'
                        )
                      ),
                      fat: Math.round(preset.fat || 0),
                      energyUnit: getEnergyUnitString(energyUnit),
                      defaultValue:
                        '{{calories}} {{energyUnit}}, {{protein}}g P, {{carbs}}g C, {{fat}}g F',
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-full bg-card px-3 text-xs"
                    onClick={() => handleEditPresetClick(preset)}
                  >
                    <Edit className="w-3.5 h-3.5 mr-1" />
                    {t('goals.goalsSettings.edit', 'Edit')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-full px-3 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => preset.id && handleDeletePreset(preset.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" />
                    {t('goals.goalsSettings.delete', 'Delete')}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
