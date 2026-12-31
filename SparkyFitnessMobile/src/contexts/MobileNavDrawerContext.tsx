import { createContext, useContext } from 'react';
import { addSheetRef } from '../components/AddSheet';

export type ShellTabName = 'Dashboard' | 'Diary' | 'Library' | 'Settings';

export interface MobileNavDrawerContextValue {
  isOpen: boolean;
  activeTab: ShellTabName;
  openDrawer: () => void;
  closeDrawer: () => void;
  openQuickLog: () => void;
}

const DEFAULT_VALUE: MobileNavDrawerContextValue = {
  isOpen: false,
  activeTab: 'Dashboard',
  openDrawer: () => {},
  closeDrawer: () => {},
  openQuickLog: () => addSheetRef.current?.present(),
};

export const MobileNavDrawerContext =
  createContext<MobileNavDrawerContextValue>(DEFAULT_VALUE);

export function useMobileNavDrawer(): MobileNavDrawerContextValue {
  return useContext(MobileNavDrawerContext);
}
