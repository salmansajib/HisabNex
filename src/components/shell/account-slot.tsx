"use client";

import { createContext, useContext, type ReactNode } from "react";

const AccountContext = createContext<ReactNode>(null);

/** Carries the account menu, which is rendered on the server, to the header of every page. */
export function AccountProvider({ account, children }: { account: ReactNode; children: ReactNode }) {
  return <AccountContext value={account}>{children}</AccountContext>;
}

/** The account menu at the end of a page's header. Phones have the same things in Settings. */
export function AccountSlot() {
  return <div className="hidden shrink-0 md:block">{useContext(AccountContext)}</div>;
}
