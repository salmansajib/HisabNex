"use client";

import { useEffect } from "react";

import { forgetCopy } from "@/lib/offline/sync";

/** On the sign-in page: a session that ended may not leave balances on the device. */
export function ForgetCopy() {
  useEffect(() => void forgetCopy(), []);
  return null;
}
