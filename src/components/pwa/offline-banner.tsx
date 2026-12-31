"use client";

import { WifiOff } from "lucide-react";
import { useOffline } from "next/offline";

import { cn } from "@/lib/utils";

/**
 * A line of status that floats just above the dock and under any open sheet.
 * `raised` puts it above another one.
 */
export function BannerPill({
  children,
  raised = false,
  tone = "plain",
}: {
  /** Nothing shows while this is null. The element stays, so screen readers announce the change. */
  children: React.ReactNode;
  raised?: boolean;
  tone?: "plain" | "alert";
}) {
  return (
    <div
      role="status"
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-[calc(var(--dock-clear)+0.75rem)] z-30 flex justify-center px-4",
        raised && "bottom-[calc(var(--dock-clear)+4rem)]",
      )}
    >
      {children && (
        <div
          className={cn(
            "flex animate-in items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold duration-250 ease-glide fade-in-0 slide-in-from-bottom-3",
            tone === "alert" ? "bg-give text-give-foreground" : "bg-foreground text-background",
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/** On the sign-in pages, where nothing works without a connection. The app itself has `AppBanner`. */
export function OfflineBanner() {
  const isOffline = useOffline();
  return (
    <BannerPill>
      {isOffline && (
        <>
          <WifiOff className="size-4 shrink-0" aria-hidden />
          Offline. Signing in needs a connection.
        </>
      )}
    </BannerPill>
  );
}
