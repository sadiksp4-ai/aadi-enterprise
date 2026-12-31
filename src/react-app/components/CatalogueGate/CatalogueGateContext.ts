import { createContext, useContext } from "react";

export type GateCatalogue = {
  slug: string;
  title: string;
  pageCount?: number;
  skuCount?: number;
  coverImage?: string;
};

export type GateRequest = {
  id: number;
  catalogue: GateCatalogue | null;
  source: string;
  onUnlocked?: () => void;
};

export type OpenCatalogueGateOptions = {
  catalogue?: GateCatalogue | null;
  source?: string;
  onUnlocked?: () => void;
};

export type CatalogueGateContextValue = {
  openGate: (options?: OpenCatalogueGateOptions) => void;
  closeGate: () => void;
  isOpen: boolean;
  unlocked: boolean;
  request: GateRequest | null;
};

export const CatalogueGateContext = createContext<CatalogueGateContextValue | null>(
  null,
);

export function useCatalogueGate(): CatalogueGateContextValue {
  const ctx = useContext(CatalogueGateContext);
  if (!ctx) {
    throw new Error("useCatalogueGate must be used inside <CatalogueGateProvider>");
  }
  return ctx;
}
