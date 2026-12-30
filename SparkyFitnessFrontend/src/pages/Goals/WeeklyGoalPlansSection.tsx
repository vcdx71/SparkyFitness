import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Edit, Trash2, Calendar } from 'lucide-react';
import { SectionHeader } from '@/components/PageHeader';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useTranslation } from 'react-i18next';
import { todayInZone, weeklyGoalPlanInForce } from '@workspace/shared';
import { useWeeklyGoalPlans } from '@/hooks/Goals/useGoals';
import { WeeklyGoalPlan } from '@/types/goals';
interface WeeklyGoalPlansSectionProps {
  handleCreateWeeklyPlanClick: () => void;
  handleEditWeeklyPlanClick: (plan: WeeklyGoalPlan) => void;
  handleDeleteWeeklyPlan: (planId: string) => void;
}
export const WeeklyGoalPlansSection = ({
  handleCreateWeeklyPlanClick,
  handleDeleteWeeklyPlan,
  handleEditWeeklyPlanClick,
}: WeeklyGoalPlansSectionProps) => {
  const { formatDateInUserTimezone, timezone } = usePreferences();
  const { t } = useTranslation();

  const { data: weeklyPlans = [] } = useWeeklyGoalPlans();
  const planInForce = weeklyGoalPlanInForce(weeklyPlans, todayInZone(timezone));
  return (
    <Card>
      <CardHeader className="pb-4">
        <SectionHeader
          icon={Calendar}
          tone="violet"
          eyebrow={t('pageHeader.sections.calendarEyebrow', 'Calendar')}
          title={t(
            'goals.goalsSettings.weeklyGoalPlans',
            'Weekly Goal Plans (WIP)'
          )}
          action={
            <Button
              size="sm"
              className="rounded-full px-3.5"
              onClick={handleCreateWeeklyPlanClick}
            >
              <PlusCircle className="w-4 h-4 mr-1.5" />
              {t('goals.goalsSettings.createNewPlan', 'Create New Plan')}
            </Button>
          }
        />
      </CardHeader>
      <CardContent>
        {weeklyPlans.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border/70 py-6 text-center text-xs text-muted-foreground">
            {t(
              'goals.goalsSettings.noWeeklyPlans',
              'No weekly goal plans defined yet. Create one to automate your goals!'
            )}
          </p>
        ) : (
          <div className="space-y-2.5">
            {weeklyPlans.map((plan) => (
              <div
                key={plan.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 px-4 py-3 transition-colors hover:border-primary/35 hover:bg-muted/35"
              >
                <div className="min-w-0">
                  <h4 className="flex items-center gap-2 font-semibold text-sm text-foreground">
                    <span>{plan.plan_name}</span>
                    {plan.id === planInForce?.id && (
                      <Badge className="rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-none text-[10px] px-2">
                        {t('goals.goalsSettings.active', 'Active')}
                      </Badge>
                    )}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {t(
                      'goals.goalsSettings.startDateToEndDate',
                      '{{start_date}} to {{end_date}}',
                      {
                        start_date: formatDateInUserTimezone(plan.start_date),
                        end_date: plan.end_date
                          ? formatDateInUserTimezone(plan.end_date)
                          : t('common.indefinite', 'Indefinite'),
                      }
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-full bg-card px-3 text-xs"
                    onClick={() => handleEditWeeklyPlanClick(plan)}
                  >
                    <Edit className="w-3.5 h-3.5 mr-1" />
                    {t('goals.goalsSettings.edit', 'Edit')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-full px-3 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => plan.id && handleDeleteWeeklyPlan(plan.id)}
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
