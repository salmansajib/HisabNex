"use client";

/** What the device keeps, as React state. Every tab shows the same. */
import { useSyncExternalStore } from "react";

import { readCopy, readOutbox, type Copy, type OutboxEntry } from "./db";

export type OfflineState = {
  /** False until the device's storage has been read. */
  ready: boolean;
  copy: Copy | null;
  outbox: OutboxEntry[];
  /** The last try to send didn't get through. */
  stuck: boolean;
};

const EMPTY: OfflineState = { ready: false, copy: null, outbox: [], stuck: false };
let state = EMPTY;
const listeners = new Set<() => void>();
let channel: BroadcastChannel | null = null;

function set(next: Partial<OfflineState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

/** Reads the storage again. Without storage (some private windows) the app works as if it were empty. */
async function reload() {
  try {
    const [copy, outbox] = await Promise.all([readCopy(), readOutbox()]);
    set({ ready: true, copy, outbox });
  } catch (error) {
    console.error("offline: can’t read this device’s storage", error);
    set({ ready: true, copy: null, outbox: [] });
  }
}

/** Call after every change to the storage. */
export async function changed() {
  await reload();
  channel?.postMessage("changed");
}

export const setStuck = (stuck: boolean) => {
  if (stuck !== state.stuck) set({ stuck });
};

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("hisabnex-offline");
    channel?.addEventListener("message", () => void reload());
    void reload();
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    channel?.close();
    channel = null;
  };
}

export const useOfflineState = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);
