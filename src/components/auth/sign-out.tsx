"use client";

import { useState, useTransition } from "react";

import { ConfirmDelete } from "@/components/hisab/confirm-delete";
import { useNeedsConnection } from "@/components/offline/connection";
import { signOut, signOutEverywhere } from "@/lib/auth/actions";
import { forgetEverything, unsentAfterLastTry } from "@/lib/offline/sync";

/**
 * Signs out and erases what this device keeps. Entries that are still waiting are sent first;
 * if that fails, `warning` asks before they are lost.
 */
export function useSignOut({ everywhere = false }: { everywhere?: boolean } = {}) {
  const [leaving, startLeaving] = useTransition();
  const [unsent, setUnsent] = useState(0);
  const blocked = useNeedsConnection();

  const leave = async () => {
    await forgetEverything();
    await (everywhere ? signOutEverywhere() : signOut());
  };
  const start = () =>
    startLeaving(async () => {
      const left = await unsentAfterLastTry();
      if (left > 0) setUnsent(left);
      else await leave();
    });

  const warning = (
    <ConfirmDelete
      open={unsent > 0}
      onOpenChange={(open) => !open && setUnsent(0)}
      title={unsent === 1 ? "Sign out and lose an entry?" : `Sign out and lose ${unsent} entries?`}
      description={unsent === 1 ? "It’s only on this device. Signing out erases it." : "They’re only on this device. Signing out erases them."}
      consequences={[unsent === 1 ? "1 entry that hasn’t been saved yet." : `${unsent} entries that haven’t been saved yet.`]}
      confirmLabel="Sign out"
      onConfirm={leave}
    />
  );
  return { start, leaving, blocked, warning };
}

export function SignOutButton({ everywhere, className, children }: { everywhere?: boolean; className?: string; children: React.ReactNode }) {
  const { start, leaving, blocked, warning } = useSignOut({ everywhere });
  return (
    <>
      <button type="button" onClick={start} disabled={leaving || blocked} title={blocked ? "Needs a connection" : undefined} className={className}>
        {children}
      </button>
      {warning}
    </>
  );
}
