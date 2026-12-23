import { feature, featureCollection, union } from '@turf/turf';
import { Feature, MultiPolygon } from 'geojson';
import { formatDateWithoutTime, Tools } from '@shared/tools/tools';
import { parseInputNumber, parseOptionalInputNumber } from '@shared/tools/form.utils';
import { BatimentPayload } from '@domains/sites/sites.models';
import {
  adresseFieldsFromSelection,
  adresseSelectionFromSite,
} from '@features/identite-site/models/identite-site-form.model';
import {
  BUILDINGS_COLORS,
  FeatureProperties,
  LayerKey,
  RNBFeatureProperties,
} from '@domains/sites/site-creation.models';
import {
  Batiment,
  BatimentFormModel,
  BatimentHpeData,
  BatimentHpeFormModel,
  EMPTY_BATIMENT_HPE_FORM_MODEL,
  NiveauHpe,
} from './batiment.model';
import { INITIAL_BATIMENT_MODEL } from './batiment.schema';

type RnbFeature = Feature<MultiPolygon, RNBFeatureProperties>;

export class BatimentFormUtils {
  public static toBatimentHpeData(value: BatimentHpeFormModel): BatimentHpeData {
    switch (value.niveauHpe) {
      case NiveauHpe.EnCours:
        return {
          niveauHpe: value.niveauHpe,
          referenceAudit: value.niveauHpeEnCours.referenceAudit || null,
          dateRealisationAudit: BatimentFormUtils.toApiDate(
            value.niveauHpeEnCours.dateRealisationAudit,
          ),
          dateEnvisageeAtteinteHpe: BatimentFormUtils.toApiDate(
            value.niveauHpeEnCours.dateEnvisageeAtteinteHpe,
          ),
        };
      case NiveauHpe.Atteint:
        return {
          niveauHpe: value.niveauHpe,
          dateAtteinteHpe: BatimentFormUtils.toApiDate(
            value.niveauHpeAtteint.dateAtteinteHpe,
          ),
        };
      default:
        return { niveauHpe: value.niveauHpe };
    }
  }

  public static toHpeDataWithoutDetails(niveauHpe: NiveauHpe): BatimentHpeData {
    return BatimentFormUtils.toBatimentHpeData({
      ...EMPTY_BATIMENT_HPE_FORM_MODEL,
      niveauHpe,
    });
  }

  public static toBatimentPayload(batiment: BatimentFormModel): BatimentPayload {
    const adresse = adresseFieldsFromSelection(batiment.adressePrincipale);
    return {
      nom: batiment.nom,
      emprise: batiment.emprise,
      usagePrincipal: batiment.usagePrincipal || null,
      rnbs: batiment.rnbs,
      anneeConstruction: parseOptionalInputNumber(batiment.anneeConstruction),
      sirenProprietaire: batiment.sirenProprietaire
        ? Tools.normalizeSiren(batiment.sirenProprietaire)
        : null,
      sirenOccupant: batiment.sirenOccupant
        ? Tools.normalizeSiren(batiment.sirenOccupant)
        : null,
      estOccupationTotale: batiment.estOccupationTotale,
      surfacePlancher: batiment.surfacePlancher
        ? parseInputNumber(batiment.surfacePlancher)
        : 0,
      estChauffeRefroidi: batiment.estChauffeRefroidi,
      surfaceChauffee:
        batiment.estChauffeRefroidi === false
          ? 0
          : parseOptionalInputNumber(batiment.surfaceChauffee),
      adressePrincipale: adresse.adressePrincipale,
      adresseManuelle: adresse.adresseManuelle,
      hpe: BatimentFormUtils.toBatimentHpeData(batiment),
    };
  }

  public static toBatimentFormModel(batiment: Batiment): BatimentFormModel {
    return {
      ...INITIAL_BATIMENT_MODEL,
      ...BatimentFormUtils.toBatimentHpeFormModel(batiment.hpe),
      id: batiment.id,
      nom: batiment.nom ?? '',
      emprise: batiment.emprise ?? INITIAL_BATIMENT_MODEL.emprise,
      usagePrincipal: batiment.usagePrincipal ?? '',
      rnbs: batiment.rnbs.map((rnb) => rnb.rnbId),
      anneeConstruction: batiment.anneeConstruction
        ? `${batiment.anneeConstruction}`
        : '',
      sirenProprietaire: batiment.sirenProprietaire
        ? `${batiment.sirenProprietaire}`
        : '',
      sirenOccupant: batiment.sirenOccupant ? `${batiment.sirenOccupant}` : '',
      estOccupationTotale:
        batiment.estOccupationTotale ?? INITIAL_BATIMENT_MODEL.estOccupationTotale,
      surfacePlancher: BatimentFormUtils.toFormNumber(batiment.surfacePlancher),
      surfaceChauffee: BatimentFormUtils.toFormNumber(batiment.surfaceChauffee),
      estChauffeRefroidi:
        batiment.estChauffeRefroidi ?? INITIAL_BATIMENT_MODEL.estChauffeRefroidi,
      adressePrincipale: adresseSelectionFromSite(batiment),
    };
  }

  public static nextBatimentName(existingNames: string[]): string {
    const usedNumbers = existingNames
      .map((nom) => /^Bâtiment (\d+)$/.exec(nom))
      .filter((match): match is RegExpExecArray => match !== null)
      .map((match) => Number(match[1]));
    const maxNumber = usedNumbers.length > 0 ? Math.max(...usedNumbers) : 0;
    return `Bâtiment ${maxNumber + 1}`;
  }

  public static fromRnbGroups(rnbGroups: string[][]): BatimentFormModel[] {
    return rnbGroups.reduce<BatimentFormModel[]>(
      (batiments, rnbs) => BatimentFormUtils.addBatiment(batiments, { rnbs }),
      [],
    );
  }

  public static addBatiment(
    batiments: BatimentFormModel[],
    { id = crypto.randomUUID(), rnbs = [] }: { id?: string; rnbs?: string[] } = {},
  ): BatimentFormModel[] {
    return [
      ...batiments,
      {
        ...INITIAL_BATIMENT_MODEL,
        id,
        nom: BatimentFormUtils.nextBatimentName(batiments.map((b) => b.nom)),
        rnbs,
      },
    ];
  }

  public static renameBatiment(
    batiments: BatimentFormModel[],
    id: string,
    nom: string,
  ): BatimentFormModel[] {
    return batiments.map((batiment) =>
      batiment.id === id ? { ...batiment, nom } : batiment,
    );
  }

  public static deleteBatiment(
    batiments: BatimentFormModel[],
    id: string,
  ): BatimentFormModel[] {
    return batiments.filter((batiment) => batiment.id !== id);
  }

  public static moveRnb(
    batiments: BatimentFormModel[],
    rnbId: string,
    target: LayerKey,
  ): BatimentFormModel[] {
    return batiments.map((batiment) => {
      const rnbs = batiment.rnbs.filter((id) => id !== rnbId);
      return {
        ...batiment,
        rnbs: batiment.id === target ? [...rnbs, rnbId] : rnbs,
      };
    });
  }

  public static createBatimentFromRnb(
    batiments: BatimentFormModel[],
    rnbId: string,
  ): BatimentFormModel[] {
    const id = crypto.randomUUID();
    return BatimentFormUtils.moveRnb(
      BatimentFormUtils.addBatiment(batiments, { id }),
      rnbId,
      id,
    );
  }

  /**
   * Bâtiments dont la composition en RNB diffère de la répartition initiale
   * (RNB reçu, retiré ou déplacé).
   */
  public static modifiedBatimentIds(
    initial: BatimentFormModel[],
    current: BatimentFormModel[],
  ): Set<string> {
    const initialRnbs = new Map(initial.map((b) => [b.id, new Set(b.rnbs)]));
    return new Set(
      current
        .filter((batiment) => {
          const before = initialRnbs.get(batiment.id) ?? new Set<string>();
          return (
            before.size !== batiment.rnbs.length ||
            batiment.rnbs.some((rnbId) => !before.has(rnbId))
          );
        })
        .map((batiment) => batiment.id),
    );
  }

  /** Bâtiments absents de la répartition initiale. */
  public static newBatimentIds(
    initial: BatimentFormModel[],
    current: BatimentFormModel[],
  ): Set<string> {
    const initialIds = new Set(initial.map((b) => b.id));
    return new Set(current.map((b) => b.id).filter((id) => !initialIds.has(id)));
  }

  public static toRnbFeatureList(
    batiments: BatimentFormModel[],
    rnbFeatures: RnbFeature[],
  ): Map<LayerKey, RnbFeature[]> {
    const featureMap = new Map(rnbFeatures.map((f) => [f.properties.id, f]));
    const assigned = new Set<string>();
    const list = new Map<LayerKey, RnbFeature[]>();
    batiments.forEach((batiment) => {
      list.set(
        batiment.id,
        batiment.rnbs.flatMap((rnbId) => {
          assigned.add(rnbId);
          const rnbFeature = featureMap.get(rnbId);
          return rnbFeature ? [rnbFeature] : [];
        }),
      );
    });
    const dissociated = rnbFeatures.filter((f) => !assigned.has(f.properties.id));
    if (dissociated.length > 0) {
      list.set('dissociated', dissociated);
    }
    return list;
  }

  /** Remplace l'emprise de chaque bâtiment par la fusion des shapes de ses RNB. */
  public static withMergedEmprises(
    batiments: BatimentFormModel[],
    rnbFeatures: RnbFeature[],
  ): BatimentFormModel[] {
    const featureMap = new Map(rnbFeatures.map((f) => [f.properties.id, f]));
    return batiments.map((batiment) => {
      const features = batiment.rnbs.flatMap((rnbId) => featureMap.get(rnbId) ?? []);
      if (features.length === 0) return batiment;
      const merged =
        features.length === 1 ? features[0] : union(featureCollection(features));
      return merged
        ? { ...batiment, emprise: Tools.convertToMultiPolygon(merged.geometry) }
        : batiment;
    });
  }

  /** Une forme fusionnée par bâtiment, pour l'affichage `useMergedShapes` de la carte. */
  public static toBatimentFeatureList(
    batiments: BatimentFormModel[],
  ): Map<LayerKey, Feature<MultiPolygon, FeatureProperties>[]> {
    return new Map(
      batiments
        .filter((batiment) => batiment.emprise.coordinates.length > 0)
        .map((batiment) => [
          batiment.id,
          [feature(batiment.emprise, { id: batiment.id }, { id: batiment.id })],
        ]),
    );
  }

  public static assignColors(
    batimentIds: string[],
    previous = new Map<string, string>(),
  ): Map<string, string> {
    const colors = new Map<string, string>();
    batimentIds
      .filter((id) => previous.has(id))
      .forEach((id) => colors.set(id, previous.get(id) as string));
    batimentIds
      .filter((id) => !colors.has(id))
      .forEach((id) => {
        const used = new Set(colors.values());
        colors.set(
          id,
          BUILDINGS_COLORS.find((color) => !used.has(color)) ??
            BUILDINGS_COLORS[used.size % BUILDINGS_COLORS.length],
        );
      });
    return colors;
  }

  private static toBatimentHpeFormModel(
    hpe: BatimentHpeData | undefined,
  ): BatimentHpeFormModel {
    const empty: BatimentHpeFormModel = {
      niveauHpe: INITIAL_BATIMENT_MODEL.niveauHpe,
      niveauHpeEnCours: INITIAL_BATIMENT_MODEL.niveauHpeEnCours,
      niveauHpeAtteint: INITIAL_BATIMENT_MODEL.niveauHpeAtteint,
    };
    if (hpe === undefined) return empty;
    switch (hpe.niveauHpe) {
      case NiveauHpe.EnCours:
        return {
          ...empty,
          niveauHpe: hpe.niveauHpe,
          niveauHpeEnCours: {
            referenceAudit: hpe.referenceAudit ?? '',
            dateRealisationAudit: BatimentFormUtils.fromApiDate(hpe.dateRealisationAudit),
            dateEnvisageeAtteinteHpe: BatimentFormUtils.fromApiDate(
              hpe.dateEnvisageeAtteinteHpe,
            ),
          },
        };
      case NiveauHpe.Atteint:
        return {
          ...empty,
          niveauHpe: hpe.niveauHpe,
          niveauHpeAtteint: {
            dateAtteinteHpe: BatimentFormUtils.fromApiDate(hpe.dateAtteinteHpe),
          },
        };
      default:
        return { ...empty, niveauHpe: hpe.niveauHpe };
    }
  }

  private static toFormNumber(value: number | null | undefined): string {
    return value !== null && value !== undefined ? `${Math.round(value)}` : '';
  }

  private static fromApiDate(date: string | null): Date | null {
    return date ? new Date(date) : null;
  }

  private static toApiDate(date: Date | null): string | null {
    return date ? formatDateWithoutTime(date) : null;
  }
}
