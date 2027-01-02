import type React from 'react';
import { useTranslation } from 'react-i18next';
import { PILL_TAB_RAIL_CLASS } from '@/components/pageHeaderStyles';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import MealPlanCalendar from '@/pages/Foods/MealPlanCalendar';
import { MealPlannerWeek } from './MealPlannerWeek';

const PLANNER_TAB_TRIGGER_CLASS =
  'flex-none shrink-0 whitespace-nowrap rounded-xl px-3.5 h-8 text-xs font-medium text-muted-foreground transition-all hover:text-foreground hover:bg-background/60 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs data-[state=active]:ring-1 data-[state=active]:ring-border/75 data-[state=active]:font-semibold';

/**
 * The Foods page's meal plans: the dated planner (any day, as far ahead as
 * wanted) and the repeating weekly plans, which are unchanged.
 */
export const MealPlanSection: React.FC = () => {
  const { t } = useTranslation();
  return (
    <Tabs defaultValue="planner" className="space-y-4">
      <TabsList className={PILL_TAB_RAIL_CLASS}>
        <TabsTrigger value="planner" className={PLANNER_TAB_TRIGGER_CLASS}>
          {t('mealPlanner.tabPlanner', 'Planner')}
        </TabsTrigger>
        <TabsTrigger value="repeating" className={PLANNER_TAB_TRIGGER_CLASS}>
          {t('mealPlanner.tabRepeating', 'Repeating')}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="planner">
        <MealPlannerWeek />
      </TabsContent>
      <TabsContent value="repeating">
        <MealPlanCalendar />
      </TabsContent>
    </Tabs>
  );
};
