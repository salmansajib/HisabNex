"use client";

import { WifiOff } from "lucide-react";
import { useOffline } from "next/offline";

/**
 * Shown on every screen while there is no connection. Sits just above the tab bar and
 * under any open sheet; the sheet's own button says when a save is waiting.
 */
export function OfflineBanner() {
  const isOffline = useOffline();
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(max(1.25rem,env(safe-area-inset-bottom))+76px)] z-30 flex justify-center px-5 md:bottom-5"
    >
      {isOffline && (
        <p className="flex animate-in duration-250 ease-glide fade-in-0 slide-in-from-bottom-3 items-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-[13px] font-semibold text-background">
          <WifiOff className="size-4 shrink-0" aria-hidden />
          Offline. Keep the app open to save.
        </p>
      )}
    </div>
  );
}
