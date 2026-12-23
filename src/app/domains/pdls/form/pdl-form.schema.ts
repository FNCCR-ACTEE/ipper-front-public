import { Signal } from '@angular/core';
import {
  applyEach,
  applyWhen,
  debounce,
  hidden,
  maxLength,
  readonly,
  required,
  schema,
  validate,
  type SchemaPath,
  type SchemaPathTree,
} from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import { pdlIdentifierCheck } from '@shared/tools/signal-async-validators';
import {
  alphanumericWithHyphen,
  booleanRequired,
  forbiddenSpecialChars,
  gpsCoordinates,
  maxNumber,
  minNumber,
  nonNegativeInteger,
  PDL_IDENTIFIER_MAX_LENGTH,
  PDL_IDENTIFIER_MIN_LENGTH,
} from '@shared/tools/signal-validators';
import { TYPE_RATTACHEMENT } from '@domains/pdls/models/pdl-type-rattachement.model';
import { armoireFormSchema } from './armoire-form.schema';
import {
  BatimentFormDistribution,
  PdlFormModel,
  SiteFormDistribution,
} from './pdl-form.model';

export interface PdlFormSchemaContext {
  opId: Signal<string | null>;
  isUpdate: Signal<boolean>;
  repartitionType: Signal<'site' | 'batiment'>;
  withPdlNumberVerification: Signal<boolean>;
  originalPdlIdentifier: Signal<string | null>;
}

type PdlFormPathTree = SchemaPathTree<PdlFormModel>;

export const RESEAU_DISTRIBUTION_TYPES = ['electricite', 'gaz_naturel'] as const;
const DISTRIBUTEUR_EAU_MAX_LENGTH = 255;
const WATER_TYPES = ['eau'] as const;
const FORMATTED_IDENTIFIER_TYPES = [
  ...RESEAU_DISTRIBUTION_TYPES,
  ...WATER_TYPES,
] as const;
const COMMUNICANT_TYPES = ['electricite', 'gaz_naturel'] as const;
const SELECTABLE_UNIT_TYPES = [
  'gaz_naturel_liquefie',
  'propane',
  'butane',
  'plaquettes_industrie',
  'plaquettes_forestieres',
  'pellets',
  'bois_buches',
  'fioul_domestique',
] as const;

// gaz_naturel : unité au choix mais facultative (le back met kWh par défaut)
const EDITABLE_UNIT_TYPES = [...SELECTABLE_UNIT_TYPES, 'gaz_naturel'] as const;
const VOLUME_TYPES = [
  'gaz_naturel_liquefie',
  'propane',
  'butane',
  'plaquettes_industrie',
  'plaquettes_forestieres',
  'pellets',
  'bois_buches',
  'fioul_domestique',
] as const;
const NO_DEVICE_INFO_TYPES = [
  'gaz_naturel_liquefie',
  'propane',
  'butane',
  'plaquettes_industrie',
  'plaquettes_forestieres',
  'pellets',
  'bois_buches',
  'fioul_domestique',
  'charbon_agglomeres_briquettes',
  'autres_combustibles_fossiles',
  ...WATER_TYPES,
] as const;
const TARIF_TYPES = ['electricite'] as const;
const PUISSANCE_TYPES = ['electricite', 'rcu', 'rfu'] as const;
const GAZ_NATUREL_TYPES = ['gaz_naturel'] as const;
const RCU_RFU_TYPES = ['rcu', 'rfu'] as const;
const DESCRIPTION_EQUIPEMENTS_TYPES = ['electricite'] as const;
const ECLAIRAGE_PUBLIC_TYPES = ['electricite'] as const;

export function pdlFormSchema(
  pdlFormPathTree: PdlFormPathTree,
  context: PdlFormSchemaContext,
): void {
  required(pdlFormPathTree.typeEnergie);
  maxLength(pdlFormPathTree.description, 500, {
    message: getMessageError('ER_007', { max: 500 }),
  });

  applyIdentifiantPdlRules(pdlFormPathTree, context);
  applyCustomIdentifierRules(pdlFormPathTree);
  applyCommunicantRules(pdlFormPathTree, context);
  applyUniteRules(pdlFormPathTree, context);
  applyVolumeDeStockageRules(pdlFormPathTree);
  applyDeviceInfoRules(pdlFormPathTree);
  applyPositionRules(pdlFormPathTree);
  applyDescriptionEquipementsRules(pdlFormPathTree);
  applyContratRules(pdlFormPathTree);
  applyDistributionRules(pdlFormPathTree, context);
  applyRattachementRules(pdlFormPathTree);
  applyWaterRules(pdlFormPathTree);
}

function includes(list: readonly string[], value: string): boolean {
  return (list as string[]).includes(value);
}

function applyIdentifiantPdlRules(
  pdlFormPathTree: PdlFormPathTree,
  context: PdlFormSchemaContext,
): void {
  required(pdlFormPathTree.pdlIdentifier, {
    message: getMessageError('ER_002'),
  });
  readonly(pdlFormPathTree.pdlIdentifier, ({ valueOf }) => {
    if (context.withPdlNumberVerification()) return true;
    const type = valueOf(pdlFormPathTree.typeEnergie) ?? '';
    return context.isUpdate() && includes(RESEAU_DISTRIBUTION_TYPES, type);
  });

  applyWhen(
    pdlFormPathTree.pdlIdentifier,
    ({ valueOf }) =>
      includes(FORMATTED_IDENTIFIER_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
    (path) => {
      alphanumericWithHyphen(path);
      validate(path, ({ value }) => {
        const val = value();
        if (!val) return null;
        if (val.length < PDL_IDENTIFIER_MIN_LENGTH) {
          return {
            kind: 'minLength',
            message: getMessageError('ER_006', { min: PDL_IDENTIFIER_MIN_LENGTH }),
          };
        }
        if (val.length > PDL_IDENTIFIER_MAX_LENGTH) {
          return {
            kind: 'maxLength',
            message: getMessageError('ER_007', { max: PDL_IDENTIFIER_MAX_LENGTH }),
          };
        }
        return null;
      });
    },
  );

  applyWhen(
    pdlFormPathTree.pdlIdentifier,
    ({ valueOf }) =>
      !includes(FORMATTED_IDENTIFIER_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
    (path) => {
      forbiddenSpecialChars(path);
      maxLength(path, 50, {
        message: getMessageError('ER_007', { max: 50 }),
      });
    },
  );

  debounce(pdlFormPathTree.pdlIdentifier, 300);

  pdlIdentifierCheck(pdlFormPathTree.pdlIdentifier, ({ value, valueOf, state }) => {
    const op = context.opId();
    const type = valueOf(pdlFormPathTree.typeEnergie);
    // La validation a déjà été faite sur l'étape précédente
    if (!context.isUpdate() && context.withPdlNumberVerification()) return undefined;
    // En modification, si l'identifiant n'a pas changé, inutile de revérifier
    if (context.isUpdate() && value() === context.originalPdlIdentifier())
      return undefined;
    if (!op || !type || !state.dirty()) return undefined;
    return { opId: op, typeEnergie: type };
  });
}

function applyCustomIdentifierRules(pdlFormPathTree: PdlFormPathTree): void {
  forbiddenSpecialChars(pdlFormPathTree.customIdentifier);
  maxLength(pdlFormPathTree.customIdentifier, 50, {
    message: getMessageError('ER_007', { max: 50 }),
  });
}

function applyCommunicantRules(
  pdlFormPathTree: PdlFormPathTree,
  context: PdlFormSchemaContext,
): void {
  hidden(
    pdlFormPathTree.estCommunicant,
    ({ valueOf }) =>
      !includes(COMMUNICANT_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  booleanRequired(pdlFormPathTree.estCommunicant, {
    when: ({ valueOf }) =>
      includes(COMMUNICANT_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  });
  readonly(pdlFormPathTree.estCommunicant, () => context.withPdlNumberVerification());
}

function applyUniteRules(
  pdlFormPathTree: PdlFormPathTree,
  context: PdlFormSchemaContext,
): void {
  required(pdlFormPathTree.unit, {
    when: ({ valueOf }) =>
      includes(SELECTABLE_UNIT_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  });
  readonly(pdlFormPathTree.unit, ({ valueOf }) => {
    if (context.isUpdate()) {
      return true;
    }
    return !includes(EDITABLE_UNIT_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? '');
  });
}

function applyVolumeDeStockageRules(pdlFormPathTree: PdlFormPathTree): void {
  hidden(
    pdlFormPathTree.volumeDeStockage,
    ({ valueOf }) => !includes(VOLUME_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  nonNegativeInteger(pdlFormPathTree.volumeDeStockage);
}

function applyDeviceInfoRules(pdlFormPathTree: PdlFormPathTree): void {
  hidden(pdlFormPathTree.marqueModele, ({ valueOf }) =>
    includes(NO_DEVICE_INFO_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  hidden(pdlFormPathTree.dateMiseEnService, ({ valueOf }) =>
    includes(NO_DEVICE_INFO_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  forbiddenSpecialChars(pdlFormPathTree.marqueModele);
  maxLength(pdlFormPathTree.marqueModele, 50, {
    message: getMessageError('ER_007', { max: 50 }),
  });
}

function applyPositionRules(pdlFormPathTree: PdlFormPathTree): void {
  gpsCoordinates(pdlFormPathTree.position);
}

function applyDescriptionEquipementsRules(pdlFormPathTree: PdlFormPathTree): void {
  hidden(
    pdlFormPathTree.descriptionEquipements,
    ({ valueOf }) =>
      !includes(
        DESCRIPTION_EQUIPEMENTS_TYPES,
        valueOf(pdlFormPathTree.typeEnergie) ?? '',
      ),
  );
  maxLength(pdlFormPathTree.descriptionEquipements, 500, {
    message: getMessageError('ER_007', { max: 500 }),
  });
}

function applyContratRules(pdlFormPathTree: PdlFormPathTree): void {
  hidden(
    pdlFormPathTree.contrat.tarif,
    ({ valueOf }) => !includes(TARIF_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  hidden(
    pdlFormPathTree.contrat.puissanceSouscrite,
    ({ valueOf }) =>
      !includes(PUISSANCE_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  hidden(
    pdlFormPathTree.contrat.consommationAnnuelleReference,
    ({ valueOf }) =>
      !includes(GAZ_NATUREL_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  hidden(
    pdlFormPathTree.contrat.profilConsommation,
    ({ valueOf }) =>
      !includes(GAZ_NATUREL_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  hidden(
    pdlFormPathTree.contrat.optionTarifaire,
    ({ valueOf }) =>
      !includes(GAZ_NATUREL_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  hidden(
    pdlFormPathTree.contrat.prestataireReseau,
    ({ valueOf }) => !includes(RCU_RFU_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  hidden(
    pdlFormPathTree.contrat.sousStationAssociee,
    ({ valueOf }) => !includes(RCU_RFU_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  forbiddenSpecialChars(pdlFormPathTree.contrat.identifiant);
  maxLength(pdlFormPathTree.contrat.identifiant, 50, {
    message: getMessageError('ER_007', { max: 50 }),
  });
  forbiddenSpecialChars(pdlFormPathTree.contrat.fournisseur);
  maxLength(pdlFormPathTree.contrat.fournisseur, 50, {
    message: getMessageError('ER_007', { max: 50 }),
  });
  nonNegativeInteger(pdlFormPathTree.contrat.puissanceSouscrite);
  nonNegativeInteger(pdlFormPathTree.contrat.consommationAnnuelleReference);
  forbiddenSpecialChars(pdlFormPathTree.contrat.prestataireReseau);
  maxLength(pdlFormPathTree.contrat.prestataireReseau, 50, {
    message: getMessageError('ER_007', { max: 50 }),
  });
  forbiddenSpecialChars(pdlFormPathTree.contrat.sousStationAssociee);
  maxLength(pdlFormPathTree.contrat.sousStationAssociee, 50, {
    message: getMessageError('ER_007', { max: 50 }),
  });
  validate(pdlFormPathTree.contrat.dateDebut, ({ value, valueOf }) => {
    const debut = value();
    const fin = valueOf(pdlFormPathTree.contrat.dateFin);
    if (debut && fin && debut > fin) {
      return { kind: 'dateOrder', message: getMessageError('ER_030') };
    }
    return null;
  });
  validate(pdlFormPathTree.contrat.dateFin, ({ value, valueOf }) => {
    const fin = value();
    const debut = valueOf(pdlFormPathTree.contrat.dateDebut);
    if (fin && debut && fin < debut) {
      return { kind: 'dateOrder', message: getMessageError('ER_015') };
    }
    return null;
  });
}

function applyDistributionRules(
  pdlFormPathTree: PdlFormPathTree,
  context: PdlFormSchemaContext,
): void {
  applyEach(
    pdlFormPathTree.distribution.items,
    schema<SiteFormDistribution>((item) => {
      applyWhen(
        item.percentage,
        () => context.repartitionType() === 'site',
        (percentage) => {
          minNumber(percentage, 1);
          maxNumber(percentage, 100);
        },
      );
      required(item.percentage, {
        when: () => context.repartitionType() === 'site',
      });
      validate(item.percentage, ({ valueOf }) => {
        if (context.repartitionType() === 'batiment') {
          const batiments = valueOf(item.batiments);
          const hasAtLeastOne = batiments.some((b) => !!b.percentage);
          if (!hasAtLeastOne) {
            return { kind: 'missingBatimentPercentage' };
          }
          return null;
        }
        const allItems = valueOf(pdlFormPathTree.distribution.items);
        const total = allItems.reduce((sum, i) => sum + Number(i.percentage || 0), 0);
        if (total > 100) {
          return { kind: 'sumExceeds100', message: getMessageError('ER_031') };
        }
        return null;
      });
      applyEach(
        item.batiments,
        schema<BatimentFormDistribution>((batiment) => {
          applyWhen(
            batiment.percentage,
            () => context.repartitionType() === 'batiment',
            (percentage) => {
              minNumber(percentage, 0);
              maxNumber(percentage, 100);
            },
          );
          validate(batiment.percentage, ({ value, valueOf }) => {
            if (context.repartitionType() !== 'batiment') return null;
            const currentValue = Number(value() || 0);
            if (currentValue === 0) {
              const siteBatiments = valueOf(item.batiments);
              const hasAnyWithValue = siteBatiments.some(
                (b) => Number(b.percentage || 0) > 0,
              );
              if (!hasAnyWithValue) {
                return { kind: 'allBatiZeroPercentage' };
              }
            }
            const allItems = valueOf(pdlFormPathTree.distribution.items);
            const total = allItems.reduce(
              (sum, site) =>
                sum + site.batiments.reduce((s, b) => s + Number(b.percentage || 0), 0),
              0,
            );
            if (total > 100) {
              return { kind: 'sumExceeds100', message: getMessageError('ER_031') };
            }
            return null;
          });
        }),
      );
    }),
  );
}

function applyRattachementRules(pdlFormPathTree: PdlFormPathTree): void {
  hidden(
    pdlFormPathTree.typeRattachement,
    ({ valueOf }) =>
      !includes(ECLAIRAGE_PUBLIC_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  hidden(
    pdlFormPathTree.armoire,
    ({ valueOf }) =>
      valueOf(pdlFormPathTree.typeRattachement) !== TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE,
  );
  applyWhen(
    pdlFormPathTree.armoire,
    ({ valueOf }) =>
      valueOf(pdlFormPathTree.typeRattachement) === TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE,
    armoireFormSchema,
  );
}

function applyWaterRules(pdlFormPathTree: PdlFormPathTree): void {
  hidden(
    pdlFormPathTree.distributeurEau,
    ({ valueOf }) => !includes(WATER_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
  );
  forbiddenSpecialChars(pdlFormPathTree.distributeurEau);
  maxLength(pdlFormPathTree.distributeurEau, DISTRIBUTEUR_EAU_MAX_LENGTH, {
    message: getMessageError('ER_007', { max: DISTRIBUTEUR_EAU_MAX_LENGTH }),
  });

  const hiddenForWater: SchemaPath<unknown>[] = [
    pdlFormPathTree.unit,
    pdlFormPathTree.position,
    pdlFormPathTree.contrat.identifiant,
    pdlFormPathTree.contrat.fournisseur,
    pdlFormPathTree.contrat.dateDebut,
    pdlFormPathTree.contrat.dateFin,
  ];
  hiddenForWater.forEach((path) =>
    hidden(path, ({ valueOf }) =>
      includes(WATER_TYPES, valueOf(pdlFormPathTree.typeEnergie) ?? ''),
    ),
  );
}
