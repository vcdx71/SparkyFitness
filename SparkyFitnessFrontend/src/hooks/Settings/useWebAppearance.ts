import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_WEB_APPEARANCE,
  parseWebAppearance,
  type WebAppearance,
} from '@workspace/shared';
import {
  getWebAppearance,
  resetWebAppearance,
  saveWebAppearance,
} from '@/api/Settings/dashboardLayouts';

const APPEARANCE_STORAGE_PREFIX = 'sparky_web_appearance:';
const LEGACY_THEME_STORAGE_KEY = 'theme';

const readLegacyTheme = (): Partial<WebAppearance> => {
  try {
    const saved = localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (saved === 'whoop') {
      return {
        themePreset: 'whoop',
        themeMode: 'dark',
        themeAccent: 'teal',
      };
    }
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return { themeMode: saved };
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }
  return {};
};

const storageKeyFor = (userId: string | null | undefined) =>
  `${APPEARANCE_STORAGE_PREFIX}${userId || 'guest'}`;

const readCachedAppearance = (
  userId: string | null | undefined
): WebAppearance => {
  try {
    const raw =
      localStorage.getItem(storageKeyFor(userId)) ??
      localStorage.getItem(storageKeyFor('guest'));
    if (raw) {
      return parseWebAppearance(JSON.parse(raw));
    }
  } catch {
    // Fall through to legacy migration
  }
  return parseWebAppearance(readLegacyTheme());
};

export const writeCachedAppearance = (
  userId: string | null | undefined,
  appearance: WebAppearance
) => {
  try {
    const serialized = JSON.stringify(appearance);
    localStorage.setItem(storageKeyFor(userId), serialized);
    localStorage.setItem(storageKeyFor('guest'), serialized);
    localStorage.setItem(
      LEGACY_THEME_STORAGE_KEY,
      appearance.themePreset === 'whoop' ? 'whoop' : appearance.themeMode
    );
  } catch {
    // Ignore storage write errors
  }
};

/**
 * Loads and persists per-user web appearance settings via
 * `/api/dashboard-layouts/web-appearance`, backed by a per-user localStorage
 * cache for instant paint without a flash of the wrong theme.
 */
export function useWebAppearanceSync(userId: string | null) {
  const userKey = userId ?? 'guest';
  const [storedByUser, setStoredByUser] = useState<
    Record<string, WebAppearance>
  >({});
  const [isSavingAppearance, setIsSavingAppearance] = useState(false);

  const appearance = useMemo(
    () => storedByUser[userKey] ?? readCachedAppearance(userId),
    [storedByUser, userKey, userId]
  );

  // Track latest user & request sequence so stale network answers from another
  // account or earlier clicks never overwrite newer choices.
  const activeUserRef = useRef<string | null>(userId);
  const saveSeqRef = useRef(0);
  const appearanceRef = useRef<WebAppearance>(appearance);
  useEffect(() => {
    appearanceRef.current = appearance;
  }, [appearance]);

  useEffect(() => {
    activeUserRef.current = userId;
    saveSeqRef.current += 1;

    if (!userId) return;

    let cancelled = false;
    const loadSeq = saveSeqRef.current;

    void getWebAppearance()
      .then((remote) => {
        if (
          cancelled ||
          activeUserRef.current !== userId ||
          saveSeqRef.current !== loadSeq
        ) {
          return;
        }
        if (remote) {
          setStoredByUser((prev) => ({ ...prev, [userId]: remote }));
          writeCachedAppearance(userId, remote);
        }
      })
      .catch(() => {
        // Older server or transient network error: keep local cache silently
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const persistAppearance = useCallback((next: WebAppearance) => {
    const targetUser = activeUserRef.current;
    if (!targetUser) return;
    saveSeqRef.current += 1;
    const seq = saveSeqRef.current;
    setIsSavingAppearance(true);

    void saveWebAppearance(next)
      .then((saved) => {
        if (
          activeUserRef.current === targetUser &&
          saveSeqRef.current === seq
        ) {
          setStoredByUser((prev) => ({ ...prev, [targetUser]: saved }));
          writeCachedAppearance(targetUser, saved);
        }
      })
      .catch(() => {
        // Keep optimistic local preference if server rejects (e.g. acting on behalf or older server)
      })
      .finally(() => {
        if (saveSeqRef.current === seq) {
          setIsSavingAppearance(false);
        }
      });
  }, []);

  const updateAppearance = useCallback(
    (patch: Partial<WebAppearance>) => {
      const targetKey = activeUserRef.current ?? 'guest';
      const next: WebAppearance = { ...appearanceRef.current, ...patch };
      appearanceRef.current = next;
      setStoredByUser((prev) => ({ ...prev, [targetKey]: next }));
      persistAppearance(next);
    },
    [persistAppearance]
  );

  const resetAppearance = useCallback(() => {
    const targetUser = activeUserRef.current;
    const targetKey = targetUser ?? 'guest';
    const next = { ...DEFAULT_WEB_APPEARANCE };
    appearanceRef.current = next;
    setStoredByUser((prev) => ({ ...prev, [targetKey]: next }));
    writeCachedAppearance(targetUser, next);
    if (!targetUser) return;
    saveSeqRef.current += 1;
    const seq = saveSeqRef.current;
    setIsSavingAppearance(true);
    void resetWebAppearance()
      .catch(() => {
        // Ignore if row never existed
      })
      .finally(() => {
        if (saveSeqRef.current === seq) {
          setIsSavingAppearance(false);
        }
      });
  }, []);

  return {
    appearance,
    appearanceRef,
    updateAppearance,
    resetAppearance,
    isSavingAppearance,
  };
}
