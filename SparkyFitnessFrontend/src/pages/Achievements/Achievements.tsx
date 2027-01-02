import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/PageHeader';
import { PILL_TAB_RAIL_CLASS } from '@/components/pageHeaderStyles';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import {
  useAchievementsOverview,
  useAchievementsStatus,
} from '@/hooks/Achievements/useAchievements';
import { AwardShare, type SharedAward } from './AwardShare';
import { BadgesTab } from './BadgesTab';
import { EventsTab } from './EventsTab';
import { LeaderboardTab } from './LeaderboardTab';
import { LevelCard, StreakCard } from './LevelPanel';
import { LevelsTab } from './LevelsTab';
import { LoadFailed } from './LoadFailed';
import { TodayTab } from './TodayTab';

const Notice = ({ children }: { children: string }) => (
  <Card>
    <CardContent className="p-4 text-sm text-muted-foreground">
      {children}
    </CardContent>
  </Card>
);

/** `/achievements`: owner-only, and only while the admin switch is on. */
const Achievements = () => {
  const { t } = useTranslation();
  const { isActingOnBehalf } = useActiveUser();
  const status = useAchievementsStatus();
  const enabled = !isActingOnBehalf && status.data?.enabled === true;
  const { data, isLoading, refetch } = useAchievementsOverview(enabled);
  const [shared, setShared] = useState<SharedAward | null>(null);

  // Another account took over: its page does not reopen the last share.
  if (!data && shared !== null) setShared(null);

  const content = () => {
    if (isActingOnBehalf)
      return (
        <Notice>
          {t(
            'achievements.ownOnly',
            'Achievements are personal. Switch back to your own account to see yours.'
          )}
        </Notice>
      );
    if (status.isLoading || isLoading)
      return <Skeleton className="h-64 w-full rounded-2xl" />;
    if (status.data && !status.data.enabled)
      return (
        <Notice>
          {t(
            'achievements.disabled',
            'Achievements are turned off on this server. An admin can turn them on in Admin settings.'
          )}
        </Notice>
      );
    if (!data)
      return (
        <LoadFailed
          onRetry={() => void (enabled ? refetch() : status.refetch())}
        />
      );
    const tabs = [
      {
        id: 'today',
        label: t('achievements.tabs.today', 'Today'),
        body: <TodayTab overview={data} />,
      },
      {
        id: 'badges',
        label: t('achievements.tabs.badges', 'Badges'),
        body: <BadgesTab overview={data} onShare={setShared} />,
      },
      {
        id: 'events',
        label: t('achievements.tabs.events', 'Events'),
        body: <EventsTab today={data.today.day} />,
      },
      {
        id: 'levels',
        label: t('achievements.tabs.levels', 'Levels'),
        body: <LevelsTab overview={data} />,
      },
      {
        id: 'leaderboard',
        label: t('achievements.tabs.leaderboard', 'Leaderboard'),
        body: <LeaderboardTab overview={data} />,
      },
    ];
    return (
      <div className="grid items-start gap-5 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <aside className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <LevelCard overview={data} onShare={() => setShared('level')} />
          <StreakCard overview={data} />
        </aside>
        <Tabs defaultValue="today" className="min-w-0">
          <TabsList
            className={cn(
              PILL_TAB_RAIL_CLASS,
              'flex h-auto w-full justify-start'
            )}
          >
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="flex-1 shrink-0 whitespace-nowrap rounded-xl px-3.5 h-8 text-xs font-medium data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs data-[state=active]:ring-1 data-[state=active]:ring-border/75 data-[state=active]:font-semibold"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {tabs.map((tab) => (
            <TabsContent key={tab.id} value={tab.id} className="mt-4">
              {tab.body}
            </TabsContent>
          ))}
        </Tabs>
        {shared && (
          <AwardShare
            award={shared}
            overview={data}
            onClose={() => setShared(null)}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('pageHeader.eyebrows.achievements', 'Milestones & XP')}
        title={t('achievements.title', 'Achievements')}
        description={t(
          'pageHeader.subtitles.achievements',
          'Track XP, levels, weekly quests, and earned badges.'
        )}
      />
      {content()}
    </div>
  );
};

export default Achievements;
