import { computed, resource, ResourceRef, ResourceStatus } from '@angular/core';
import { AdresseImport } from '@domains/sites/sites.models';
import { BaseAdresse } from '@shared/types/adresse.types';
import { Point } from 'geojson';
import { feature } from '@turf/turf';
import { Tools } from '@shared/tools/tools';
import {
  AdresseBan,
  AdressOption,
  RNBFeature,
} from '@domains/sites/site-creation.models';
import {
  ADRESSE_SUGGESTIONS_LIMIT,
  ADRESSE_SUGGESTION_TYPES,
  BAN_SEARCH_DEBOUNCE_MS,
  BAN_SEARCH_MIN_LENGTH,
  BanSearchResponse,
  AdresseFields,
  AdresseResolue,
  AdresseSuggestion,
  AdresseSuggestionOption,
  AdresseSuggestionType,
  RNB,
  RnbAdress,
  SiteAdresse,
} from '@domains/adresses/adresses.models';

/** Une seule famille à la fois : références cadastrales, sinon identifiants RNB. */
export type AdresseSuggestionQuery = { references: string[] } | { rnbIds: string[] };

export interface AdresseSuggestionSource {
  references?: readonly (string | null | undefined)[] | null;
  rnbIds?: readonly (string | null | undefined)[] | null;
}

const SUGGESTION_QUERY_LIMIT = 50;

export class AdressesUtils {
  public static formatCommune(
    adresse:
      { nomCommune?: string | null; codePostal?: string | null } | null | undefined,
  ): string | null {
    if (!adresse?.nomCommune) return null;
    return adresse.codePostal
      ? `${adresse.nomCommune} (${adresse.codePostal})`
      : adresse.nomCommune;
  }

  /**
   * Retourne une adresse complète formatée (conforme norme AFNOR)
   * Exemple: "12 bis, Rue de la Paix 75002 Paris"
   */
  public static formatAdresse(adresse: BaseAdresse | null): string {
    if (!adresse) return '';
    return `${AdressesUtils.formatRue(adresse)} ${adresse.codePostal} ${adresse.nomCommune}`;
  }

  public static formatAdresseFromImport(adresse: AdresseImport | null): string {
    if (!adresse) return '';
    return [adresse.label, adresse.codePostal, adresse.nomCommune]
      .filter(Boolean)
      .join(' ');
  }

  public static resolveAdresse(fields: AdresseFields): AdresseResolue | null {
    if (fields.adressePrincipale) {
      return { source: 'ban', adresse: fields.adressePrincipale };
    }
    const adresseManuelle = fields.adresseManuelle?.trim();
    if (adresseManuelle) {
      return { source: 'manuelle', adresse: adresseManuelle };
    }
    if (
      fields.adresseImport &&
      AdressesUtils.formatAdresseFromImport(fields.adresseImport)
    ) {
      return { source: 'import', adresse: fields.adresseImport };
    }
    return null;
  }

  public static formatAdresseResolue(resolue: AdresseResolue | null): string | null {
    switch (resolue?.source) {
      case 'ban':
        return AdressesUtils.formatAdresse(resolue.adresse);
      case 'manuelle':
        return resolue.adresse;
      case 'import':
        return AdressesUtils.formatAdresseFromImport(resolue.adresse);
      default:
        return null;
    }
  }

  public static formatRueResolue(resolue: AdresseResolue | null): string | null {
    switch (resolue?.source) {
      case 'ban':
        return AdressesUtils.formatRue(resolue.adresse) || null;
      case 'manuelle':
        return resolue.adresse;
      case 'import':
        return resolue.adresse.label?.trim() || null;
      default:
        return null;
    }
  }

  public static formatCommuneResolue(resolue: AdresseResolue | null): string | null {
    switch (resolue?.source) {
      case 'ban':
        return AdressesUtils.formatCommune(resolue.adresse);
      case 'import':
        return AdressesUtils.formatCommune(resolue.adresse);
      default:
        return null;
    }
  }

  /**
   * Retourne uniquement la rue formatée (numéro + suffixe + nom de voie)
   * Exemple: "12 bis, Rue de la Paix"
   */
  public static formatRue(adresse: BaseAdresse | null): string {
    if (!adresse || !adresse.nomVoie) return '';
    const rep = adresse.rep ? ` ${adresse.rep}` : '';
    return adresse.numero
      ? `${adresse.numero}${rep}, ${adresse.nomVoie}`
      : adresse.nomVoie;
  }

  /**
   * Convertie une adresse d'un RNB en adresse IPPER
   */
  public static convertRnbAdresstoAdress(
    adresse: RnbAdress,
    position?: Point,
  ): AdresseBan {
    return {
      cleInteropBan: adresse.cleInteropBan,
      codeInsee: adresse.codeInsee,
      codePostal: adresse.codePostal,
      nomCommune: adresse.nomCommune,
      nomVoie: adresse.nomVoie,
      numero: Number(adresse.numero),
      rep: adresse.rep,
      position: position ?? null,
    };
  }

  public static getAdressOption(adresse: AdresseBan): AdressOption {
    return {
      label: AdressesUtils.formatRue(adresse),
      value: adresse.cleInteropBan,
      commune: `${adresse.codePostal} ${adresse.nomCommune}`,
    };
  }

  /** Mètres entiers sous 1 000 m, kilomètres avec une décimale à partir de 1 000 m. */
  public static formatDistance(distanceM: number): string {
    if (!Number.isFinite(distanceM) || distanceM < 0) {
      return '0 m';
    }
    if (distanceM >= 1000) {
      const formatted = new Intl.NumberFormat('fr-FR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(distanceM / 1000);
      return `${formatted} km`;
    }
    return `${Math.round(distanceM)} m`;
  }

  /**
   * Références cadastrales en priorité, sinon identifiants RNB.
   * `undefined` lorsque les suggestions ne doivent pas être chargées.
   * Une requête vide déclenche quand même le chargement, pour afficher l'état vide.
   */
  public static suggestionQuery(
    enabled: boolean,
    source: AdresseSuggestionSource,
  ): AdresseSuggestionQuery | undefined {
    if (!enabled) return undefined;

    const references = AdressesUtils.uniqueLimited(source.references ?? []);
    if (references.length > 0) return { references };

    const rnbIds = AdressesUtils.uniqueLimited(source.rnbIds ?? []);
    if (rnbIds.length > 0) return { rnbIds };

    return { references: [] };
  }

  public static async loadSuggestions(
    query: AdresseSuggestionQuery,
    fetchSuggestions: (query: AdresseSuggestionQuery) => Promise<AdresseSuggestion[]>,
  ): Promise<AdresseSuggestion[]> {
    const values = 'rnbIds' in query ? query.rnbIds : query.references;
    if (values.length === 0) return [];

    try {
      return await fetchSuggestions(query);
    } catch {
      return [];
    }
  }

  public static adresseSuggestionsResource(config: {
    enabled: () => boolean;
    references: () => AdresseSuggestionSource['references'];
    rnbIds: () => AdresseSuggestionSource['rnbIds'];
    fetchSuggestions: (query: AdresseSuggestionQuery) => Promise<AdresseSuggestion[]>;
  }): ResourceRef<AdresseSuggestion[]> {
    // La requête est reconstruite à chaque lecture. Sans cette égalité, une mise à
    // jour sans rapport (usage du bâtiment, par exemple) relance le chargement et
    // vide la liste le temps de la réponse.
    const query = computed(
      () =>
        AdressesUtils.suggestionQuery(config.enabled(), {
          references: config.references(),
          rnbIds: config.rnbIds(),
        }),
      { equal: AdressesUtils.sameSuggestionQuery },
    );

    return resource({
      params: () => query(),
      loader: ({ params }) =>
        AdressesUtils.loadSuggestions(params, config.fetchSuggestions),
      defaultValue: [],
    });
  }

  /** Vrai une fois le chargement terminé, en mode actif, sans adresse affichable. */
  public static isSuggestionsEmpty(
    enabled: boolean,
    suggestions: {
      status: () => ResourceStatus;
      value: () => AdresseSuggestion[];
    },
  ): boolean {
    if (!enabled) return false;
    const hasSuggestion =
      AdressesUtils.toSuggestionOptions(suggestions.value()).length > 0;
    const status = suggestions.status();
    return !hasSuggestion && (status === 'resolved' || status === 'error');
  }

  /**
   * Conserve l'ordre de l'API (rattachee_rnb puis proximite_parcelle),
   * ignore les autres types et limite à 10 adresses.
   */
  public static toSuggestionOptions(
    items: AdresseSuggestion[],
  ): AdresseSuggestionOption[] {
    const options: AdresseSuggestionOption[] = [];
    const seen = new Set<string>();

    for (const item of items) {
      if (options.length >= ADRESSE_SUGGESTIONS_LIMIT) {
        break;
      }
      if (!AdressesUtils.isSuggestionType(item.type) || !item.adresse?.cleInteropBan) {
        continue;
      }
      if (seen.has(item.adresse.cleInteropBan)) {
        continue;
      }
      seen.add(item.adresse.cleInteropBan);
      options.push({
        value: item.adresse.cleInteropBan,
        label: AdressesUtils.formatAdresse(item.adresse),
        rue: AdressesUtils.formatRue(item.adresse),
        commune: [item.adresse.codePostal, item.adresse.nomCommune]
          .filter(Boolean)
          .join(' '),
        distanceLabel: AdressesUtils.formatDistance(item.distanceM),
        type: item.type,
      });
    }

    return options;
  }

  private static sameSuggestionQuery(
    previous: AdresseSuggestionQuery | undefined,
    next: AdresseSuggestionQuery | undefined,
  ): boolean {
    if (previous === next) return true;
    if (!previous || !next) return false;

    const previousIsReferences = 'references' in previous;
    const nextIsReferences = 'references' in next;
    if (previousIsReferences !== nextIsReferences) return false;

    const previousIds = previousIsReferences ? previous.references : previous.rnbIds;
    const nextIds = nextIsReferences ? next.references : next.rnbIds;
    return (
      previousIds.length === nextIds.length &&
      previousIds.every((id, index) => id === nextIds[index])
    );
  }

  private static isSuggestionType(type: string): type is AdresseSuggestionType {
    return (ADRESSE_SUGGESTION_TYPES as readonly string[]).includes(type);
  }

  private static uniqueLimited(values: readonly (string | null | undefined)[]): string[] {
    const unique = new Set<string>();
    for (const value of values) {
      const trimmed = value?.trim();
      if (!trimmed || unique.has(trimmed)) continue;
      unique.add(trimmed);
      if (unique.size >= SUGGESTION_QUERY_LIMIT) break;
    }
    return [...unique];
  }

  public static toBanAdresses(response: BanSearchResponse): AdresseBan[] {
    return response.features
      .filter((feature) => feature.properties.housenumber)
      .map(({ geometry, properties }) => {
        const housenumber = properties.housenumber ?? '';
        const numero = Number.parseInt(housenumber, 10);
        const rep = housenumber.slice(String(numero).length).trim();
        return {
          cleInteropBan: properties.id,
          numero,
          rep: rep || null,
          nomVoie: properties.street ?? properties.name,
          codePostal: properties.postcode,
          codeInsee: properties.citycode,
          nomCommune: properties.city,
          position: geometry,
        };
      })
      .filter((adresse) => Number.isFinite(adresse.numero));
  }

  public static banSearchResource(config: {
    text: () => string;
    search: (text: string) => Promise<AdresseBan[]>;
  }): ResourceRef<AdresseBan[]> {
    return resource({
      params: () => {
        const text = config.text().trim();
        return text.length >= BAN_SEARCH_MIN_LENGTH ? text : undefined;
      },
      loader: async ({ params, abortSignal }) => {
        await new Promise((resolve) => setTimeout(resolve, BAN_SEARCH_DEBOUNCE_MS));
        if (abortSignal.aborted) return [];
        try {
          return await config.search(params);
        } catch {
          return [];
        }
      },
      defaultValue: [],
    });
  }

  /**
   * Transforme les réponses RNB en liste d'adresses groupées par id,
   * avec fusion des batIds pour les adresses partagées entre bâtiments.
   */
  public static mapAndGroupAdresses(
    rnbResponses: RNB[],
    params: { siteId: string; rnbs: { rnb: string; batId: string }[] },
  ): SiteAdresse[] {
    const allAdresses = rnbResponses.flatMap((rnb) => {
      const batIds = params.rnbs
        .filter((rnbObj) => rnbObj.rnb === rnb.rnbId)
        .map((rnbObj) => rnbObj.batId);
      return rnb.adresses
        .filter((adresse) => adresse.cleInteropBan !== null)
        .map((adresse) => ({
          id: adresse.cleInteropBan,
          siteId: params.siteId,
          adresse,
          batIds,
          point: rnb.position,
        }));
    });

    const grouped = new Map<string, SiteAdresse>();
    for (const entry of allAdresses) {
      const existing = grouped.get(entry.id);
      if (existing) {
        existing.batIds = [...new Set([...existing.batIds, ...entry.batIds])];
      } else {
        grouped.set(entry.id, entry);
      }
    }
    return [...grouped.values()];
  }
  public static toRnbFeatures(
    references: readonly string[],
    rnbsByParcelle: Record<string, RNB[]>,
  ): RNBFeature[] {
    return AdressesUtils.uniqueRnbsOfParcelles(references, rnbsByParcelle).map(
      ({ rnb, parcelleId }) =>
        feature(Tools.convertToMultiPolygon(rnb.emprise), {
          id: rnb.rnbId,
          parcelleId,
          point: rnb.position,
        }),
    );
  }

  public static toAdresseListPerRnb(
    references: readonly string[],
    rnbsByParcelle: Record<string, RNB[]>,
  ): Map<string, AdresseBan[]> {
    return new Map(
      AdressesUtils.uniqueRnbsOfParcelles(references, rnbsByParcelle).map(({ rnb }) => [
        rnb.rnbId,
        rnb.adresses.map((adresse) =>
          AdressesUtils.convertRnbAdresstoAdress(adresse, rnb.position),
        ),
      ]),
    );
  }

  private static uniqueRnbsOfParcelles(
    references: readonly string[],
    rnbsByParcelle: Record<string, RNB[]>,
  ): { rnb: RNB; parcelleId: string }[] {
    const seen = new Set<string>();
    return references.flatMap((parcelleId) =>
      (rnbsByParcelle[parcelleId] ?? [])
        .filter((rnb) => !seen.has(rnb.rnbId) && seen.add(rnb.rnbId))
        .map((rnb) => ({ rnb, parcelleId })),
    );
  }
}
