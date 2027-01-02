import { epleyOneRepMaxKg } from '@workspace/shared';
import { useTranslation } from 'react-i18next';
import { formatDateToYYYYMMDD } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import SetPerformanceAnalysisChart from './SetPerformanceAnalysisChart';
import { usePreferences } from '@/contexts/PreferencesContext';
import { formatNumber, formatWeight } from '@/utils/numberFormatting';
import {
  FaDumbbell,
  FaClock,
  FaWeightHanging,
  FaRedo,
  FaTrophy,
  FaWeight,
  FaChartLine,
} from 'react-icons/fa';
import { WorkoutData } from '@/types/reports';

interface WorkoutEndCondition {
  conditionTypeKey?: string;
}

interface WorkoutWeightUnit {
  unitKey?: string;
}

interface WorkoutStep {
  type?: string;
  workoutSteps?: WorkoutStep[];
  weightValue?: number;
  endCondition?: WorkoutEndCondition;
  endConditionValue?: number;
  exerciseName?: string;
  category?: string;
  weightUnit?: WorkoutWeightUnit;
}

// Garmin sends weightValue -1 for "no weight"; keep in sync with
// garminActivityProcessor.ts.
const hasStepWeight = (
  step: WorkoutStep
): step is WorkoutStep & { weightValue: number } =>
  typeof step.weightValue === 'number' && step.weightValue > 0;

interface WorkoutSegment {
  segmentOrder?: number;
  workoutSteps?: WorkoutStep[];
}

interface WorkoutReportVisualizerProps {
  workoutData: WorkoutData;
}

interface SetPerformanceData {
  setName: string;
  avgWeight: number;
  avgReps: number;
}

interface PrProgressionData {
  date: string;
  oneRM: number;
  weight: number;
  reps: number;
}

const WorkoutReportVisualizer = ({
  workoutData,
}: WorkoutReportVisualizerProps) => {
  const { t } = useTranslation();
  const { weightUnit, convertWeight } = usePreferences();

  if (!workoutData) return null;

  const { description, sportType, estimatedDurationInSecs, workoutSegments } =
    workoutData;

  const getAllExecutableSteps = (segments: WorkoutSegment[]): WorkoutStep[] => {
    const executableSteps: WorkoutStep[] = [];
    segments?.forEach((segment) => {
      segment.workoutSteps?.forEach((step: WorkoutStep) => {
        if (step.type === 'ExecutableStepDTO') {
          executableSteps.push(step);
        } else if (step.type === 'RepeatGroupDTO' && step.workoutSteps) {
          step.workoutSteps.forEach((nestedStep: WorkoutStep) => {
            if (nestedStep.type === 'ExecutableStepDTO') {
              executableSteps.push(nestedStep);
            }
          });
        }
      });
    });
    return executableSteps;
  };

  const allExecutableSteps = getAllExecutableSteps(
    (workoutSegments as unknown as WorkoutSegment[]) || []
  );

  const totalVolume =
    allExecutableSteps.reduce((total, step) => {
      if (
        hasStepWeight(step) &&
        step.endCondition?.conditionTypeKey === 'reps'
      ) {
        const weight = convertWeight(
          step.weightValue,
          step.weightUnit?.unitKey === 'pound' ? 'lbs' : 'kg',
          'kg'
        );
        const reps = step.endConditionValue || 0;
        return total + weight * reps;
      }
      return total;
    }, 0) || 0;

  const totalReps =
    allExecutableSteps.reduce((total, step) => {
      if (step.endCondition?.conditionTypeKey === 'reps') {
        return total + (step.endConditionValue || 0);
      }
      return total;
    }, 0) || 0;

  const setPerformanceData: Record<string, SetPerformanceData[]> = {};

  allExecutableSteps.forEach((step: WorkoutStep, stepIndex: number) => {
    if (step.exerciseName) {
      const exerciseName = step.exerciseName;
      const setName = `Set ${stepIndex + 1}`;
      const weight = hasStepWeight(step)
        ? convertWeight(
            step.weightValue,
            step.weightUnit?.unitKey === 'pound' ? 'lbs' : 'kg',
            'kg'
          )
        : 0;
      const reps = step.endConditionValue || 0;

      if (!setPerformanceData[exerciseName]) {
        setPerformanceData[exerciseName] = [];
      }
      setPerformanceData[exerciseName].push({
        setName,
        avgWeight: weight,
        avgReps: reps,
      });
    }
  });

  const prProgressionData: Record<string, PrProgressionData[]> = {};
  const today = formatDateToYYYYMMDD(new Date());

  allExecutableSteps.forEach((step) => {
    if (step.exerciseName && hasStepWeight(step)) {
      const exerciseName = step.exerciseName;
      const weight = convertWeight(
        step.weightValue,
        step.weightUnit?.unitKey === 'pound' ? 'lbs' : 'kg',
        'kg'
      );
      const reps = step.endConditionValue || 0;
      const oneRM = epleyOneRepMaxKg(weight, reps);

      if (!prProgressionData[exerciseName]) {
        prProgressionData[exerciseName] = [];
      }
      const existingPr = prProgressionData[exerciseName][0];
      // A long set has no estimated 1RM (0); it still counts for weight and
      // reps, and the heavier one stands in when no set has an estimate.
      if (
        !existingPr ||
        oneRM > existingPr.oneRM ||
        (oneRM === 0 && existingPr.oneRM === 0 && weight > existingPr.weight)
      ) {
        prProgressionData[exerciseName] = [
          { date: today ?? '', oneRM, weight, reps },
        ];
      }
    }
  });

  return (
    <>
      <div className="mb-8">
        <h3 className="text-lg font-bold tracking-tight text-foreground mb-3">
          {t('workoutReport.workoutStats', 'Workout Stats')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('workoutReport.sport', 'Sport')}
              </CardTitle>
              <FaDumbbell className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums text-foreground">
                {sportType?.sportTypeKey || t('common.notApplicable', 'N/A')}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('workoutReport.estDuration', 'Est. Duration')}
              </CardTitle>
              <FaClock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums text-foreground">
                {estimatedDurationInSecs
                  ? `${(estimatedDurationInSecs / 60).toFixed(0)} min`
                  : t('common.notApplicable', 'N/A')}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('workoutReport.totalVolume', 'Total Volume')}
              </CardTitle>
              <FaWeightHanging className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums text-foreground">
                {formatWeight(totalVolume, weightUnit)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('workoutReport.totalReps', 'Total Reps')}
              </CardTitle>
              <FaRedo className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums text-foreground">
                {formatNumber(Math.round(totalReps))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {description && (
        <div className="mb-8">
          <h3 className="text-lg font-bold tracking-tight text-foreground mb-2">
            {t('workoutReport.description', 'Description')}
          </h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      )}

      {allExecutableSteps.length > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-bold tracking-tight text-foreground mb-3">
            {t('workoutReport.workoutSteps', 'Workout Steps')}
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-xs">
            <table className="min-w-full divide-y divide-border/60">
              <thead className="bg-muted/35">
                <tr>
                  <th
                    scope="col"
                    className="px-5 py-3 text-left text-[11px] font-bold text-muted-foreground uppercase tracking-wider"
                  >
                    {t('workoutReport.step', 'Step')}
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3 text-left text-[11px] font-bold text-muted-foreground uppercase tracking-wider"
                  >
                    {t('workoutReport.exercise', 'Exercise')}
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3 text-left text-[11px] font-bold text-muted-foreground uppercase tracking-wider"
                  >
                    {t('workoutReport.target', 'Target')}
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3 text-left text-[11px] font-bold text-muted-foreground uppercase tracking-wider"
                  >
                    {t('workoutReport.weight2', 'Weight ({{weightUnit}})', {
                      weightUnit,
                    })}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-card divide-y divide-border/60">
                {allExecutableSteps.map((step: WorkoutStep, index: number) => (
                  <tr
                    key={index}
                    className="transition-colors hover:bg-muted/25"
                  >
                    <td className="px-5 py-3.5 whitespace-nowrap text-sm font-semibold tabular-nums text-foreground">
                      {index + 1}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-sm font-medium text-foreground">
                      {step.exerciseName ||
                        step.category ||
                        t('common.notApplicable', 'N/A')}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-sm tabular-nums text-muted-foreground">
                      <span>{step.endConditionValue}</span>{' '}
                      <span>{step.endCondition?.conditionTypeKey}</span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-sm tabular-nums text-muted-foreground">
                      {hasStepWeight(step)
                        ? formatWeight(
                            convertWeight(
                              step.weightValue,
                              step.weightUnit?.unitKey === 'pound'
                                ? 'lbs'
                                : 'kg',
                              'kg'
                            ),
                            weightUnit
                          )
                        : t('common.notApplicable', 'N/A')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {Object.keys(setPerformanceData).length > 0 && (
        <div className="mb-8">
          <h3 className="text-xl font-semibold mb-2">
            {t(
              'workoutReport.setPerformanceAnalysis',
              'Set Performance Analysis'
            )}
          </h3>
          {Object.entries(setPerformanceData).map(([exerciseName, data]) => (
            <SetPerformanceAnalysisChart
              key={`set-performance-${exerciseName}`}
              setPerformanceData={data.map((d) => ({
                setName: d.setName,
                avgWeight: d.avgWeight,
                avgReps: d.avgReps,
              }))}
              exerciseName={exerciseName}
            />
          ))}
        </div>
      )}

      {Object.keys(prProgressionData).length > 0 && (
        <div className="mb-8">
          <h3 className="text-xl font-semibold mb-2">
            {t('workoutReport.personalRecords', 'Personal Records (PRs)')}
          </h3>
          {Object.entries(prProgressionData).map(([exerciseName, data]) => (
            <Card key={`pr-progression-${exerciseName}`} className="mb-4">
              <CardHeader>
                <CardTitle className="text-sm">
                  {t('workoutReport.pRs', 'PRs - {{exerciseName}}', {
                    exerciseName,
                  })}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {data.map((pr, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-2"
                  >
                    {pr.oneRM > 0 && (
                      <div className="flex flex-col items-center justify-center p-3 border border-border/60 bg-muted/25 rounded-xl">
                        <FaTrophy className="h-5 w-5 text-amber-500 mb-1" />
                        <span className="text-lg font-bold tabular-nums text-foreground">
                          {formatWeight(pr.oneRM, weightUnit)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {t('workoutReport.estimated1RM', 'Estimated 1RM')}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-col items-center justify-center p-3 border border-border/60 bg-muted/25 rounded-xl">
                      <FaWeight className="h-5 w-5 text-rose-500 mb-1" />
                      <span className="text-lg font-bold tabular-nums text-foreground">
                        {formatWeight(pr.weight, weightUnit)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t('workoutReport.maxWeight', 'Max Weight')}
                      </span>
                    </div>
                    <div className="flex flex-col items-center justify-center p-3 border border-border/60 bg-muted/25 rounded-xl">
                      <FaChartLine className="h-5 w-5 text-emerald-500 mb-1" />
                      <span className="text-lg font-bold tabular-nums text-foreground">
                        {t('workoutReport.reps2', '{{reps}} reps', {
                          reps: formatNumber(Math.round(pr.reps)),
                        })}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t('workoutReport.maxReps', 'Max Reps')}
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
};

export default WorkoutReportVisualizer;
