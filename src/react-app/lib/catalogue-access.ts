import { useSyncExternalStore } from "react";
import { CATALOGUE_GATE_CONFIG } from "./catalogue-config";

export const CATALOGUE_ACCESS_STORAGE_KEY = "aadi_catalogue_access_v1";

export type CatalogueAccess = {
  unlockedAt: string;
  name: string;
  email: string;
  expiresAt: string;
};

type Listener = () => void;

const listeners = new Set<Listener>();
let snapshot: CatalogueAccess | null | undefined;

function parseStoredAccess(raw: string | null): CatalogueAccess | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Record<string, unknown>;
    const unlockedAt = value.unlockedAt;
    const name = value.name;
    const email = value.email;
    const expiresAt = value.expiresAt;
    if (
      typeof unlockedAt !== "string" ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof expiresAt !== "string"
    ) {
      return null;
    }
    const unlockedMs = Date.parse(unlockedAt);
    const expiresMs = Date.parse(expiresAt);
    if (!Number.isFinite(unlockedMs) || !Number.isFinite(expiresMs)) return null;
    if (expiresMs <= Date.now()) return null;
    return { unlockedAt, name, email, expiresAt };
  } catch {
    return null;
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

function refreshFromStorage(): CatalogueAccess | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(CATALOGUE_ACCESS_STORAGE_KEY);
  } catch {
    raw = null;
  }
  const next = parseStoredAccess(raw);
  snapshot = next;
  return next;
}

/** Current unlock record, or null when locked/expired/malformed. */
export function getCatalogueAccess(): CatalogueAccess | null {
  if (snapshot === undefined) return refreshFromStorage();
  if (snapshot && Date.parse(snapshot.expiresAt) <= Date.now()) {
    snapshot = null;
  }
  return snapshot;
}

export function isCatalogueUnlocked(): boolean {
  if (!CATALOGUE_GATE_CONFIG.gateEnabled) return true;
  return getCatalogueAccess() !== null;
}

export function grantCatalogueAccess(input: {
  name: string;
  email: string;
}): CatalogueAccess {
  const now = new Date();
  const expires = new Date(
    now.getTime() + CATALOGUE_GATE_CONFIG.unlockDays * 24 * 60 * 60 * 1000,
  );
  const record: CatalogueAccess = {
    unlockedAt: now.toISOString(),
    name: input.name,
    email: input.email,
    expiresAt: expires.toISOString(),
  };
  snapshot = record;
  try {
    window.localStorage.setItem(CATALOGUE_ACCESS_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Private browsing / storage disabled: keep the in-memory unlock for this tab.
  }
  emit();
  return record;
}

export function clearCatalogueAccess(): void {
  snapshot = null;
  try {
    window.localStorage.removeItem(CATALOGUE_ACCESS_STORAGE_KEY);
  } catch {
    // Ignore unavailable storage.
  }
  emit();
}

export function subscribeCatalogueAccess(listener: Listener): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== CATALOGUE_ACCESS_STORAGE_KEY) return;
      refreshFromStorage();
      emit();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

/** React hook: returns the unlock record (or null) and re-renders on change. */
export function useCatalogueAccess(): CatalogueAccess | null {
  return useSyncExternalStore(
    subscribeCatalogueAccess,
    getCatalogueAccess,
    () => null,
  );
}

if (import.meta.env.DEV && typeof window !== "undefined") {
  (window as Window & { __resetCatalogueGate?: () => void }).__resetCatalogueGate =
    () => {
      clearCatalogueAccess();
    };
}
