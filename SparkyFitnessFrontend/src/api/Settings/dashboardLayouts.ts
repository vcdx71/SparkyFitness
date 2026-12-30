import {
  WEB_APPEARANCE_PAGE_KEY,
  WEB_TABS_PAGE_KEY,
  parseWebAppearance,
  type WebAppearance,
  type WebHideableTabId,
} from '@workspace/shared';
import { apiCall } from '@/api/api';
import { knownHiddenWebTabs } from '@/constants/webTabs';
import type { DashboardLayouts } from '@/utils/dashboardLayout';

export interface SavedDashboardLayout {
  layout: DashboardLayouts;
  hidden: string[];
  updated_at?: string;
}

export interface DashboardLayoutPayload {
  layout: DashboardLayouts;
  hidden: string[];
}

export const getDashboardLayout = async (
  pageKey: string
): Promise<SavedDashboardLayout | null> => {
  return apiCall(`/dashboard-layouts/${pageKey}`, {
    method: 'GET',
    suppress404Toast: true,
  });
};

export const saveDashboardLayout = async (
  pageKey: string,
  payload: DashboardLayoutPayload
): Promise<SavedDashboardLayout> => {
  return apiCall(`/dashboard-layouts/${pageKey}`, {
    method: 'PUT',
    body: payload,
  });
};

/** The main web tabs the person turned off; none saved means every tab shows. */
export const getHiddenWebTabs = async (): Promise<WebHideableTabId[]> => {
  const saved = await apiCall<{ hidden?: unknown } | null>(
    `/dashboard-layouts/${WEB_TABS_PAGE_KEY}`,
    { method: 'GET', suppress404Toast: true }
  );
  return knownHiddenWebTabs(saved?.hidden);
};

export const saveHiddenWebTabs = async (
  hidden: WebHideableTabId[]
): Promise<WebHideableTabId[]> => {
  const saved = await apiCall<{ hidden?: unknown } | null>(
    `/dashboard-layouts/${WEB_TABS_PAGE_KEY}`,
    { method: 'PUT', body: { layout: {}, hidden } }
  );
  return knownHiddenWebTabs(saved?.hidden);
};

export const resetDashboardLayout = async (pageKey: string): Promise<void> => {
  return apiCall(`/dashboard-layouts/${pageKey}`, {
    method: 'DELETE',
    responseType: 'text',
  });
};

/** Per-user web navigation and theme customization; null when never saved. */
export const getWebAppearance = async (): Promise<WebAppearance | null> => {
  const saved = await apiCall<{ layout?: unknown } | null>(
    `/dashboard-layouts/${WEB_APPEARANCE_PAGE_KEY}`,
    { method: 'GET', suppress404Toast: true, suppressErrorToast: true }
  );
  if (!saved?.layout) return null;
  return parseWebAppearance(saved.layout);
};

export const saveWebAppearance = async (
  appearance: WebAppearance
): Promise<WebAppearance> => {
  const saved = await apiCall<{ layout?: unknown } | null>(
    `/dashboard-layouts/${WEB_APPEARANCE_PAGE_KEY}`,
    { method: 'PUT', body: { layout: appearance, hidden: [] } }
  );
  return parseWebAppearance(saved?.layout, appearance);
};

export const resetWebAppearance = async (): Promise<void> => {
  await resetDashboardLayout(WEB_APPEARANCE_PAGE_KEY);
};
