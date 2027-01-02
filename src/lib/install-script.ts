declare global {
  interface Window {
    /** The browser's unused offer to install the app, kept by CATCH_INSTALL_OFFER. */
    installOffer?: InstallOffer | null;
  }
}

/** Chrome's, Edge's and Samsung Internet's install event. Not in TypeScript's DOM types; Safari and Firefox don't have it. */
type InstallOffer = Event & { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> };

/**
 * Runs at the start of <body>. The browser makes its offer once, sometimes before React has
 * started, so a listener in an effect can miss it. `preventDefault` stops the automatic
 * banner: the button is in Settings.
 */
export const CATCH_INSTALL_OFFER = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.installOffer=e})`;
