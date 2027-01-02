"use client";

import { Download } from "lucide-react";
import { useState } from "react";

import { ContactSheet } from "@/components/hisab/add-contact";
import { Card } from "@/components/hisab/bits";
import { showInstallDialog, useInstalled } from "@/lib/install";
import { installHelp, installPlace } from "@/lib/install-help";
import { button } from "@/lib/ui";

/**
 * Settings: install HisabNex. The button opens the browser's own dialog where there is one,
 * and otherwise the steps for this browser. Hidden once it is running as an installed app.
 */
export function InstallCard() {
  const installed = useInstalled();
  const [showSteps, setShowSteps] = useState(false);
  if (installed !== false) return null;

  const help = installHelp(installPlace(navigator.userAgent, navigator.maxTouchPoints));
  const install = async () => {
    if (!(await showInstallDialog())) setShowSteps(true);
  };

  return (
    <Card title="Install app">
      <p className="-mt-2 text-xs text-muted-foreground">Open HisabNex like any other app, full screen and without the browser bar.</p>
      <button type="button" onClick={install} className={button.primary}>
        <Download className="size-4" aria-hidden />
        Install HisabNex
      </button>

      <ContactSheet open={showSteps} onOpenChange={setShowSteps} title="Install HisabNex" description={help.intro}>
        {() => (
          <>
            <ol className="flex list-decimal flex-col gap-2 rounded-lg bg-sunken py-3 pr-4 pl-9 text-sm font-medium marker:text-muted-foreground">
              {help.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {help.note && <p className="text-xs text-muted-foreground">{help.note}</p>}
            <button type="button" onClick={() => setShowSteps(false)} className={button.primary}>
              Got it
            </button>
          </>
        )}
      </ContactSheet>
    </Card>
  );
}
