import { useCoachesAvailable } from '@/hooks/Coaches/useCoaches';
import { useAIServices } from '@/hooks/AI/useAIServiceSettings';
import { useFastingPreferences } from '@/hooks/Fasting/useFasting';
import { useCycleSettings } from '@/hooks/useCycle';
import { useGuidedWorkoutPreferences } from '@/utils/guidedWorkoutPreferences';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { rankSettings } from '@workspace/shared';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { useOAuthAuthorizations } from '@/hooks/Auth/useOAuth';
import { useWebFeatures } from '@/hooks/Settings/useWebFeatures';
import {
  buildSettingsSearchIndex,
  type SettingsSearchEntry,
} from './settingsSearchIndex';

/**
 * Finds a setting by name. A result opens the tab and section that hold it, and
 * `useSettingsJump` scrolls to it.
 */
export function SettingsSearch() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isActingOnBehalf } = useActiveUser();
  const { data: oauth } = useOAuthAuthorizations();
  const { isShown } = useWebFeatures();
  const coaches = useCoachesAvailable();
  const { enabled: guidedMode } = useGuidedWorkoutPreferences();
  const [query, setQuery] = useState('');
  const searching = query.trim() !== '';
  const fasting = isShown('fasting');
  const cycle = isShown('cycle');
  // Fasting preferences are not read while the feature is off.
  const { data: fastingPreferences } = useFastingPreferences({
    enabled: fasting,
  });
  const { data: cycleSettings } = useCycleSettings({
    enabled: cycle && !isActingOnBehalf,
  });
  const { data: aiServices } = useAIServices({ enabled: searching });

  const results = query.trim()
    ? rankSettings(
        buildSettingsSearchIndex(t, {
          isActingOnBehalf,
          oauthClients: oauth?.enabled ?? false,
          cycle,
          fasting,
          guidedMode,
          customFasting: fastingPreferences?.default_protocol === 'Custom',
          cycleReady: !!cycleSettings?.onboarded_at,
          aiServices: aiServices?.some((s) => s.is_active) ?? false,
          coaches,
        }),
        query
      )
    : [];

  const open = (entry: SettingsSearchEntry) => {
    setQuery('');
    navigate(`/settings?section=${entry.section}`, {
      state: {
        settingsJump: {
          anchor: entry.anchor ?? null,
          fallback: entry.fallback,
        },
      },
    });
  };

  return (
    <div className="relative w-full lg:w-72">
      <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setQuery('');
          if (event.key === 'Enter' && results[0]) open(results[0]);
        }}
        placeholder={t('settings.search.placeholder', 'Search settings')}
        aria-label={t('settings.search.placeholder', 'Search settings')}
        className="h-10 rounded-full bg-card pl-10 pr-9 border-border/75 shadow-xs"
      />
      {query !== '' && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-1.5 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full"
          onClick={() => setQuery('')}
          aria-label={t('settings.search.clear', 'Clear search')}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
      {query.trim() !== '' && (
        <ul className="absolute z-30 mt-1.5 max-h-96 w-full overflow-y-auto rounded-2xl border border-border/80 bg-popover p-1.5 text-popover-foreground shadow-xl">
          {results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">
              {t('settings.search.noResults', 'No settings found')}
            </li>
          ) : (
            results.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  className="block w-full rounded-sm px-3 py-2 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                  onClick={() => open(entry)}
                >
                  <span className="block text-sm font-medium">
                    {entry.title}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {entry.path}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
