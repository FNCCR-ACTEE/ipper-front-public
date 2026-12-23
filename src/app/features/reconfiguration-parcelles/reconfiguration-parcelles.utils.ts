import { booleanPointInPolygon, pointOnFeature } from '@turf/turf';
import { Feature, MultiPolygon } from 'geojson';
import { BatimentFormModel } from '@domains/batiment/batiment.model';
import { AdresseSelection } from '@features/identite-site/models/identite-site-form.model';
import {
  ParcelleChange,
  ParcelleDeletionImpact,
} from './reconfiguration-parcelles.models';

export function isBatimentOnParcelles(
  batiment: BatimentFormModel,
  parcelleShapes: Feature<MultiPolygon>[],
): boolean {
  if (batiment.emprise.coordinates.length === 0) return false;
  const point = pointOnFeature(batiment.emprise);
  return parcelleShapes.some((shape) => booleanPointInPolygon(point, shape));
}

export function toParcelleDeletionImpact(
  reference: string,
  parcelleShape: Feature<MultiPolygon>,
  batiments: BatimentFormModel[],
  pdlIdsByBatimentId: Map<string, Set<string>>,
): ParcelleDeletionImpact {
  const deleted = batiments.filter((batiment) =>
    isBatimentOnParcelles(batiment, [parcelleShape]),
  );
  const pdlIds = deleted.flatMap((batiment) => [
    ...(pdlIdsByBatimentId.get(batiment.id) ?? []),
  ]);
  return {
    reference,
    batiments: deleted.map((batiment) => ({
      id: batiment.id,
      nom: batiment.nom,
      pdlCount: pdlIdsByBatimentId.get(batiment.id)?.size ?? 0,
    })),
    pdlCount: new Set(pdlIds).size,
  };
}

export function toParcelleChanges(
  initial: string[],
  current: string[],
): ParcelleChange[] {
  const currentSet = new Set(current);
  const initialSet = new Set(initial);
  return [
    ...initial.map((reference): ParcelleChange => ({
      reference,
      status: currentSet.has(reference) ? 'conservee' : 'supprimee',
    })),
    ...current
      .filter((reference) => !initialSet.has(reference))
      .map((reference): ParcelleChange => ({ reference, status: 'ajoutee' })),
  ];
}

export function formatAdresseSelection(
  adresse: AdresseSelection | null,
  labelsByBanId: Map<string, string>,
): string {
  if (!adresse) return '';
  if (adresse.source === 'manuelle') return adresse.valeur;
  return labelsByBanId.get(adresse.valeur) ?? '';
}
