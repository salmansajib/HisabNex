import type { Metadata } from "next";

import { OfflineApp } from "./offline-app";

export const metadata: Metadata = { robots: { index: false } };

/**
 * The app without a connection. The service worker stores this one page and answers with it for
 * every address of the app that can't be loaded. It is the same for everyone and has nobody's
 * data in it: the browser fills it in from what the device keeps.
 */
export default function OfflinePage() {
  return <OfflineApp />;
}
