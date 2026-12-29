/**
 * Media query: run motion only when the user allows it. In its own file, so code that needs
 * only this doesn't bring GSAP along to every page.
 */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
