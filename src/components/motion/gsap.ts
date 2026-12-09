"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";

gsap.registerPlugin(useGSAP);

/** Media query for gsap.matchMedia(): run motion only when the user allows it. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export { gsap, useGSAP };
