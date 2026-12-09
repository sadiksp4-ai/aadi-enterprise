import catalog from '../../../../aadi-info.json';

export interface CatalogueRecord {
  name: string;
  logo?: string;
  headline?: string;
  description?: string;
}

function normalise(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const records = new Map<string, CatalogueRecord>();

function collect(node: unknown): void {
  if (Array.isArray(node)) {
    node.forEach(collect);
    return;
  }
  if (node && typeof node === 'object') {
    const candidate = node as Partial<CatalogueRecord>;
    if (typeof candidate.name === 'string' && typeof candidate.description === 'string') {
      const key = normalise(candidate.name);
      if (!records.has(key)) {
        records.set(key, {
          name: candidate.name,
          logo: typeof candidate.logo === 'string' ? candidate.logo : undefined,
          headline: typeof candidate.headline === 'string' ? candidate.headline : undefined,
          description: candidate.description,
        });
      }
    }
    Object.values(node).forEach(collect);
  }
}

collect(catalog);

/** Exact match on the record name from aadi-info.json. Returns undefined rather than guessing. */
export function findCatalogueRecord(name: string): CatalogueRecord | undefined {
  return records.get(normalise(name));
}
