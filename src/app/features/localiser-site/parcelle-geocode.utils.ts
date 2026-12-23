import { Site } from '@domains/sites/sites.models';

export interface ParcelleGeocodeParams {
  departmentcode: string;
  municipalitycode: string;
  section: string;
  number: string;
}

export function getDepartmentCodeFromInsee(codeInsee: string): string {
  if (/^97[1-8]/.test(codeInsee) || /^98[47]/.test(codeInsee)) {
    return codeInsee.slice(0, 3);
  }
  if (codeInsee.startsWith('2A') || codeInsee.startsWith('2B')) {
    return codeInsee.slice(0, 2);
  }
  return codeInsee.slice(0, 2);
}

export function parseReferenceCadastrale(
  referenceCadastrale: string,
): ParcelleGeocodeParams | null {
  const normalized = referenceCadastrale.trim().toUpperCase();
  if (normalized.length < 14) {
    return null;
  }

  const codeInsee = normalized.slice(0, 5);
  const section = normalized.slice(8, 10);
  const rawNumber = normalized.slice(10, 14);
  const number = rawNumber.replace(/^0+/, '') || '0';

  return {
    departmentcode: getDepartmentCodeFromInsee(codeInsee),
    municipalitycode: codeInsee.slice(-3),
    section,
    number,
  };
}

export function getSiteParcelleReferences(site: Site): string[] {
  const fromParcelles = site.parcelles
    .map((parcelle) => parcelle.referenceCadastrale.trim())
    .filter(Boolean);

  if (fromParcelles.length > 0) {
    return fromParcelles;
  }

  if (!site.parcellesImport?.trim()) {
    return [];
  }

  return site.parcellesImport
    .split(/[,;]/)
    .map((reference) => reference.trim())
    .filter(Boolean);
}
