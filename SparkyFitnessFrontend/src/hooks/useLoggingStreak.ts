import { useQuery } from '@tanstack/react-query';
import {
  loggingStreakResponseSchema,
  type LoggingStreakResponse,
} from '@workspace/shared';
import { apiCall } from '@/api/api';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { useAuth } from '@/hooks/useAuth';

/**
 * Current and longest consecutive logging streak for the signed-in owner.
 * Owner-only endpoint (`/v2/reports/logging-streak`); stays disabled while
 * acting on behalf of a family member and silently ignores 404s on older servers.
 */
export function useLoggingStreak(enabled = true) {
  const { user } = useAuth();
  const { activeUserId, isActingOnBehalf } = useActiveUser();

  return useQuery<LoggingStreakResponse>({
    queryKey: ['reports', 'logging-streak', activeUserId],
    enabled: Boolean(enabled && user && !isActingOnBehalf),
    staleTime: 5 * 60 * 1000,
    retry: false,
    queryFn: async () =>
      loggingStreakResponseSchema.parse(
        await apiCall('/v2/reports/logging-streak', {
          method: 'GET',
          suppress404Toast: true,
          suppressErrorToast: true,
        })
      ),
  });
}
