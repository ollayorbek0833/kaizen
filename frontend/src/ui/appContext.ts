import { createContext, useContext } from 'react';

/** Name of the app the current page belongs to. The shell sets it; the page header shows it. */
export const AppLabelContext = createContext<string | null>(null);

export const useAppLabel = (): string | null => useContext(AppLabelContext);
