"use client";

import { Download } from "lucide-react";

import { Card } from "@/components/hisab/bits";
import { showInstallPrompt, useInstallState } from "@/lib/install";
import { button } from "@/lib/ui";

/** Settings: put HisabNex on the home screen. Hidden once it is running from there. */
export function InstallCard() {
  const state = useInstallState();
  if (!state || state === "installed") return null;

  return (
    <Card title="Install app">
      <p className="-mt-2 text-xs text-muted-foreground">Open HisabNex from your home screen, full screen and without the browser bar.</p>
      {state === "prompt" ? (
        <button type="button" onClick={showInstallPrompt} className={button.primary}>
          <Download className="size-4" aria-hidden />
          Install HisabNex
        </button>
      ) : (
        <ol className="flex list-decimal flex-col gap-1.5 rounded-lg bg-sunken py-3 pr-4 pl-9 text-[13px] font-medium marker:text-muted-foreground">
          {state === "ios" ? (
            <>
              <li>Open this page in Safari and tap the Share button.</li>
              <li>Choose “Add to Home Screen”, then tap Add.</li>
            </>
          ) : (
            <>
              <li>Open your browser’s menu.</li>
              <li>Choose “Install app” or “Add to Home screen”, if it’s there.</li>
            </>
          )}
        </ol>
      )}
    </Card>
  );
}
