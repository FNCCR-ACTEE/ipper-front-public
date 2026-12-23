import { BatimentFormModel, NIVEAU_HPE_LABELS } from '@domains/batiment/batiment.model';
import { INITIAL_BATIMENT_MODEL } from '@domains/batiment/batiment.schema';
import { formatShortDate } from '@shared/tools/tools';
import { UsagesUtils } from '@shared/tools/usages.utils';

export type ReconfigurationRemovedRnb =
  | { rnbId: string; type: 'moved'; targetBatimentId: string; targetBatimentNom: string }
  | { rnbId: string; type: 'deleted' };

export interface ReconfigurationAddedRnb {
  rnbId: string;
  type: 'attached';
  targetBatimentId: string;
  targetBatimentNom: string;
}

export type ReconfigurationFieldKey =
  | Exclude<
      keyof BatimentFormModel,
      'id' | 'emprise' | 'rnbs' | 'niveauHpeEnCours' | 'niveauHpeAtteint'
    >
  | `niveauHpeEnCours.${keyof BatimentFormModel['niveauHpeEnCours']}`
  | `niveauHpeAtteint.${keyof BatimentFormModel['niveauHpeAtteint']}`;

export interface ReconfigurationFieldChange {
  key: ReconfigurationFieldKey;
  value: string;
}

export interface ReconfigurationBatimentDiff {
  id: string;
  nom: string;
  isNew: boolean;
  isDeleted: boolean;
  isUpdated: boolean;
  removedRnbs: ReconfigurationRemovedRnb[];
  addedRnbs: ReconfigurationAddedRnb[];
  fields: ReconfigurationFieldChange[];
}

type AdresseLabels = Map<string, string>;

interface FieldDefinition {
  key: ReconfigurationFieldKey;
  format: (batiment: BatimentFormModel, adresses: AdresseLabels) => string;
}

const EMPTY_VALUE = 'Non renseigné';

const text = (value: string): string => value || EMPTY_VALUE;
const bool = (value: boolean): string => (value ? 'Oui' : 'Non');
const date = (value: Date | null): string =>
  (value && formatShortDate(value.toISOString())) || EMPTY_VALUE;
const surface = (value: string): string => (value ? `${value} m²` : EMPTY_VALUE);

const FIELDS: FieldDefinition[] = [
  { key: 'nom', format: (b) => text(b.nom) },
  {
    key: 'adressePrincipale',
    format: ({ adressePrincipale: adresse }, adresses) =>
      adresse?.source === 'suggeree'
        ? text(adresses.get(adresse.valeur) ?? adresse.valeur)
        : text(adresse?.valeur ?? ''),
  },
  {
    key: 'usagePrincipal',
    format: (b) => text(b.usagePrincipal && UsagesUtils.getUsageLabel(b.usagePrincipal)),
  },
  { key: 'anneeConstruction', format: (b) => text(b.anneeConstruction) },
  { key: 'surfacePlancher', format: (b) => surface(b.surfacePlancher) },
  { key: 'estChauffeRefroidi', format: (b) => bool(b.estChauffeRefroidi) },
  {
    key: 'surfaceChauffee',
    format: (b) => (b.estChauffeRefroidi ? surface(b.surfaceChauffee) : EMPTY_VALUE),
  },
  { key: 'sirenProprietaire', format: (b) => text(b.sirenProprietaire) },
  { key: 'sirenOccupant', format: (b) => text(b.sirenOccupant) },
  { key: 'estOccupationTotale', format: (b) => bool(b.estOccupationTotale) },
  { key: 'niveauHpe', format: (b) => NIVEAU_HPE_LABELS[b.niveauHpe] },
  {
    key: 'niveauHpeEnCours.referenceAudit',
    format: (b) =>
      b.niveauHpe === 'en_cours' ? text(b.niveauHpeEnCours.referenceAudit) : EMPTY_VALUE,
  },
  {
    key: 'niveauHpeEnCours.dateRealisationAudit',
    format: (b) =>
      b.niveauHpe === 'en_cours'
        ? date(b.niveauHpeEnCours.dateRealisationAudit)
        : EMPTY_VALUE,
  },
  {
    key: 'niveauHpeEnCours.dateEnvisageeAtteinteHpe',
    format: (b) =>
      b.niveauHpe === 'en_cours'
        ? date(b.niveauHpeEnCours.dateEnvisageeAtteinteHpe)
        : EMPTY_VALUE,
  },
  {
    key: 'niveauHpeAtteint.dateAtteinteHpe',
    format: (b) =>
      b.niveauHpe === 'atteint' ? date(b.niveauHpeAtteint.dateAtteinteHpe) : EMPTY_VALUE,
  },
];

function fieldChanges(
  before: BatimentFormModel,
  after: BatimentFormModel,
  adresses: AdresseLabels,
): ReconfigurationFieldChange[] {
  return FIELDS.flatMap(({ key, format }) => {
    const value = format(after, adresses);
    return format(before, adresses) === value ? [] : [{ key, value }];
  });
}

export function toReconfigurationDiff(
  initial: BatimentFormModel[],
  current: BatimentFormModel[],
  adresses: AdresseLabels,
): ReconfigurationBatimentDiff[] {
  const currentById = new Map(current.map((b) => [b.id, b]));
  const initialById = new Map(initial.map((b) => [b.id, b]));
  const initialBatimentByRnb = new Map(
    initial.flatMap((b) => b.rnbs.map((rnbId) => [rnbId, b] as const)),
  );
  const currentBatimentByRnb = new Map(
    current.flatMap((b) => b.rnbs.map((rnbId) => [rnbId, b] as const)),
  );

  // Côté bâtiment d'origine : RNB dissocié (deleted) ou déplacé vers un autre bâtiment (moved)
  const outgoingRnbChanges = (before: BatimentFormModel): ReconfigurationRemovedRnb[] =>
    before.rnbs.flatMap((rnbId): ReconfigurationRemovedRnb[] => {
      const target = currentBatimentByRnb.get(rnbId);
      if (target === undefined) return [{ rnbId, type: 'deleted' }];
      if (target.id === before.id) return [];
      return [
        {
          rnbId,
          type: 'moved',
          targetBatimentId: target.id,
          targetBatimentNom: target.nom,
        },
      ];
    });

  // Côté bâtiment cible : RNB rattaché depuis un autre bâtiment (attached)
  const incomingRnbChanges = (after: BatimentFormModel): ReconfigurationAddedRnb[] =>
    after.rnbs.flatMap((rnbId): ReconfigurationAddedRnb[] => {
      const origin = initialBatimentByRnb.get(rnbId);
      if (origin === undefined || origin.id === after.id) return [];
      return [
        {
          rnbId,
          type: 'attached',
          targetBatimentId: origin.id,
          targetBatimentNom: currentById.get(origin.id)?.nom ?? origin.nom,
        },
      ];
    });

  const existing = initial.map((before): ReconfigurationBatimentDiff => {
    const after = currentById.get(before.id);
    const removedRnbs = outgoingRnbChanges(before);
    const addedRnbs = after ? incomingRnbChanges(after) : [];
    const fields = after ? fieldChanges(before, after, adresses) : [];
    return {
      id: before.id,
      nom: after?.nom ?? before.nom,
      isNew: false,
      isDeleted: after === undefined,
      isUpdated:
        after !== undefined &&
        (removedRnbs.length > 0 || addedRnbs.length > 0 || fields.length > 0),
      removedRnbs,
      addedRnbs,
      fields,
    };
  });

  const created = current
    .filter((after) => !initialById.has(after.id))
    .map((after): ReconfigurationBatimentDiff => ({
      id: after.id,
      nom: after.nom,
      isNew: true,
      isDeleted: false,
      isUpdated: false,
      removedRnbs: [],
      addedRnbs: incomingRnbChanges(after),
      fields: fieldChanges(INITIAL_BATIMENT_MODEL, after, adresses),
    }));

  return [...existing, ...created];
}

export function getUpdatedRnbLabel(
  changedRnbs: ReconfigurationRemovedRnb[],
  addedRnb: ReconfigurationAddedRnb[],
): string {
  let label = '';
  if (changedRnbs.length > 0) {
    label += ` · ${changedRnbs.length} RNB dissocié${changedRnbs.length > 1 ? 's' : ''}`;
    if (changedRnbs.length === 1 && changedRnbs[0].type === 'moved') {
      label += ` (réaffecté au ${changedRnbs[0].targetBatimentNom})`;
    }
  }
  if (addedRnb.length > 0) {
    label += ` · ${addedRnb.length} RNB associé${addedRnb.length > 1 ? 's' : ''}`;
    if (addedRnb.length === 1) {
      label += ` (dissocié du ${addedRnb[0].targetBatimentNom})`;
    }
  }

  return label;
}
