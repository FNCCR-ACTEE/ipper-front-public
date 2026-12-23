import { CollectiviteAdherente } from '@domains/declarations-perimetre/declarations-perimetre.models';
import { Tools } from '@shared/tools/tools';

export const SEARCH_MIN_LENGTH = 2;

function sortKey(collectivite: CollectiviteAdherente): string {
  return Tools.normalizeString(collectivite.nom.toLocaleLowerCase());
}

export function sortCollectivites(
  collectivites: readonly CollectiviteAdherente[],
): CollectiviteAdherente[] {
  return [...collectivites].sort((a, b) => sortKey(a).localeCompare(sortKey(b), 'fr'));
}

function matchesSiren(siren: string | null, query: string): boolean {
  const digits = query.replace(/\s/g, '');
  return !!siren && digits.length > 0 && siren.includes(digits);
}

export function filterCollectivites(
  collectivites: readonly CollectiviteAdherente[],
  query: string,
): readonly CollectiviteAdherente[] {
  const term = query.trim();
  if (term.length < SEARCH_MIN_LENGTH) {
    return collectivites;
  }
  return collectivites.filter(
    (collectivite) =>
      Tools.valueIncludesTerm(collectivite.nom, term) ||
      matchesSiren(collectivite.siren, term),
  );
}
