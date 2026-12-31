"use client";

import { useOffline } from "next/offline";
import { createContext, useContext } from "react";

/** True inside the offline app (`src/app/offline`), which runs from what the device keeps. */
export const OfflineAppContext = createContext(false);

export const useIsOfflineApp = () => useContext(OfflineAppContext);

/** True while things that only the server can do, such as edits and deletes, can't be done. */
export function useNeedsConnection() {
  const isOffline = useOffline();
  return useIsOfflineApp() || isOffline;
}
