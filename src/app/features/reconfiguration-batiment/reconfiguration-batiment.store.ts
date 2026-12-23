import { computed, inject, linkedSignal } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { feature, featureCollection } from '@turf/turf';
import { Feature, MultiPolygon } from 'geojson';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { AdresseSuggestionOption } from '@domains/adresses/adresses.models';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import {
  AdresseBan,
  LayerKey,
  RNBFeatureProperties,
} from '@domains/sites/site-creation.models';
import { Tools } from '@shared/tools/tools';
import { BatimentFormModel } from '@domains/batiment/batiment.model';
import { ReconfigurationBatimentFormService } from './reconfiguration-batiment.form';
import {
  ReconfigurationBatimentDiff,
  toReconfigurationDiff,
} from './reconfiguration-batiment.utils';

export const RECONFIGURATION_TOTAL_STEPS = 3;

export interface ReconfigurationSource {
  rnbFeatures: Feature<MultiPolygon, RNBFeatureProperties>[];
  adresseListPerRnb: Map<string, AdresseBan[]>;
  selectedBatiment: LayerKey | null;
}

export interface ReconfigurationBatimentRecap {
  diff: ReconfigurationBatimentDiff;
  /** Version actuelle du bâtiment, ou version initiale s'il a été supprimé. */
  batiment: BatimentFormModel;
  /** Version initiale du bâtiment, absente pour un nouveau bâtiment. */
  initial: BatimentFormModel | undefined;
  /** Numéro du bâtiment dans le formulaire, null s'il a été supprimé. */
  number: number | null;
  adresse: string | null;
  initialAdresse: string | null;
}

export interface ReconfigurationSuccessSummary {
  deletedBatimentNoms: string[];
  impactedPdlCount: number;
}

export interface ReconfigurationUnassignedRnb {
  rnbId: string;
  /** Nom du bâtiment dont le RNB a été dissocié. */
  batimentNom: string;
}

interface ReconfigurationBatimentState {
  step: number;
  isLoaded: boolean;
  isSuccess: boolean;
  successSummary: ReconfigurationSuccessSummary | null;
  hoveredRnb: string | null;
  selectedRnb: string | null;
  selectedBatiment: LayerKey | null;
  rnbFeatures: Feature<MultiPolygon, RNBFeatureProperties>[];
  adresseListPerRnb: Map<string, AdresseBan[]>;
}

const initialState: ReconfigurationBatimentState = {
  step: 1,
  isLoaded: false,
  isSuccess: false,
  successSummary: null,
  hoveredRnb: null,
  selectedRnb: null,
  selectedBatiment: null,
  rnbFeatures: [],
  adresseListPerRnb: new Map(),
};

export const ReconfigurationBatimentStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _pdlsStore: inject(PdlsStore),
    _siteStore: inject(SiteStore),
    _formService: inject(ReconfigurationBatimentFormService),
  })),
  withComputed((store) => ({
    site: store._siteStore.selectedSite,
    _selectedFormBatiment: computed(() =>
      store._formService.batiments().find((b) => b.id === store.selectedBatiment()),
    ),
  })),
  withProps((store) => {
    const adressesApi = inject(AdressesApiService);
    const batimentAdresseSuggestions = AdressesUtils.adresseSuggestionsResource({
      enabled: () => store._selectedFormBatiment() !== undefined,
      references: () =>
        store.site()?.parcelles?.map((parcelle) => parcelle.referenceCadastrale),
      rnbIds: () => store._selectedFormBatiment()?.rnbs ?? [],
      fetchSuggestions: (query) => adressesApi.getAdresseSuggestions(query),
    });
    return {
      _batimentAdresseSuggestions: batimentAdresseSuggestions,
      // Les suggestions dépendent du bâtiment sélectionné : on conserve les libellés
      // déjà vus pour afficher l'adresse des autres bâtiments dans le récapitulatif.
      _suggestionLabels: linkedSignal<AdresseSuggestionOption[], Map<string, string>>({
        source: () =>
          AdressesUtils.toSuggestionOptions(batimentAdresseSuggestions.value()),
        computation: (options, previous) =>
          new Map([
            ...(previous?.value ?? []),
            ...options.map((option) => [option.value, option.label] as const),
          ]),
      }),
    };
  }),
  withComputed((store) => ({
    siteLoaded: computed(() => store.site() !== null && store.site() !== undefined),
    siteAdress: computed(() => {
      const adresse = store.site()?.adressePrincipale ?? null;
      return adresse ? AdressesUtils.formatAdresse(adresse) : null;
    }),
    siteFeatureList: computed(() => {
      const site = store.site();
      return featureCollection(
        site
          ? [
              feature<MultiPolygon, { parcelleId: string }>(site.emprise, {
                parcelleId: site.id,
              }),
            ]
          : [],
      );
    }),
    totalSteps: computed(() => RECONFIGURATION_TOTAL_STEPS),
    formattedAdresseByBanId: computed(
      () =>
        new Map<string, string>([
          ...store._suggestionLabels(),
          ...[...store.adresseListPerRnb().values()]
            .flat()
            .map(
              (adresse) =>
                [adresse.cleInteropBan, AdressesUtils.formatAdresse(adresse)] as const,
            ),
        ]),
    ),
    adressesForRnb: computed(() => {
      const rnbId = store.selectedRnb();
      return rnbId === null ? [] : (store.adresseListPerRnb().get(rnbId) ?? []);
    }),
    rnbFeatureList: computed(() =>
      BatimentFormUtils.toRnbFeatureList(
        store._formService.batiments(),
        store.rnbFeatures(),
      ),
    ),
    batimentFeatureList: computed(() =>
      BatimentFormUtils.toBatimentFeatureList(store._formService.batiments()),
    ),
    selectedBatimentIndex: computed(() => {
      const index = store._formService
        .batiments()
        .findIndex((b) => b.id === store.selectedBatiment());
      return index === -1 ? null : index;
    }),
    batimentAdresseOptions: computed(() =>
      AdressesUtils.toSuggestionOptions(store._batimentAdresseSuggestions.value()),
    ),
    batimentImportAdresse: computed(() => {
      const batimentId = store.selectedBatiment();
      return batimentId === null
        ? null
        : (store._formService.importAdresseByBatimentId().get(batimentId) ?? null);
    }),
    batimentAdresseSuggestionsEmpty: computed(() =>
      AdressesUtils.isSuggestionsEmpty(
        store._selectedFormBatiment() !== undefined,
        store._batimentAdresseSuggestions,
      ),
    ),
    reconfigurationDiff: computed(() => {
      const adresseLabels = new Map([
        ...store._suggestionLabels(),
        ...[...store.adresseListPerRnb().values()].flat().map((adresse) => {
          const option = AdressesUtils.getAdressOption(adresse);
          return [option.value, `${option.label}, ${option.commune}`] as const;
        }),
      ]);
      return toReconfigurationDiff(
        store._formService.initialBatiments(),
        store._formService.batiments(),
        adresseLabels,
      );
    }),
    batimentIdsWithPdl: computed(() => {
      const siteId = store.site()?.id;
      return new Set(
        store._pdlsStore
          .pdlListEntities()
          .flatMap((pdl) => pdl.distribution.items)
          .filter((item) => item.siteId === siteId)
          .flatMap((item) => item.batiments.map((b) => b.batimentId)),
      );
    }),
  })),
  withComputed((store) => ({
    // Associe chaque entrée du diff à son bâtiment par id : le diff contient aussi les
    // bâtiments supprimés, absents du formulaire (on affiche alors leur version initiale).
    batimentRecaps: computed((): ReconfigurationBatimentRecap[] => {
      const current = store._formService.batiments();
      const currentIndexById = new Map(
        current.map((batiment, index) => [batiment.id, index]),
      );
      const initialById = new Map(
        store._formService.initialBatiments().map((batiment) => [batiment.id, batiment]),
      );
      const adresses = store.formattedAdresseByBanId();
      const formatAdresse = (batiment: BatimentFormModel | undefined): string | null => {
        const adresse = batiment?.adressePrincipale;
        if (!adresse) return null;
        if (adresse.source === 'manuelle') return adresse.valeur;
        return adresses.get(adresse.valeur) ?? null;
      };

      return store.reconfigurationDiff().flatMap((diff) => {
        const index = currentIndexById.get(diff.id);
        const initial = initialById.get(diff.id);
        const batiment = index !== undefined ? current[index] : initial;
        if (batiment === undefined) return [];
        return [
          {
            diff,
            batiment,
            initial,
            number: index !== undefined ? index + 1 : null,
            adresse: formatAdresse(batiment),
            initialAdresse: formatAdresse(initial),
          },
        ];
      });
    }),
    unassignedRnbs: computed((): ReconfigurationUnassignedRnb[] =>
      store
        .reconfigurationDiff()
        .flatMap((diff) =>
          diff.removedRnbs
            .filter((rnb) => rnb.type === 'deleted')
            .map((rnb) => ({ rnbId: rnb.rnbId, batimentNom: diff.nom })),
        ),
    ),
    finalSite: computed(() =>
      featureCollection(
        store.siteFeatureList().features.map((f) => ({
          ...f,
          properties: { ...f.properties, selected: true },
        })),
      ),
    ),
    finalBatiments: computed(() =>
      featureCollection([...store.batimentFeatureList().values()].flat()),
    ),
    deletedBatiments: computed(() =>
      store.reconfigurationDiff().filter((diff) => diff.isDeleted),
    ),
    canGoToNextBatiment: computed(() => {
      const index = store.selectedBatimentIndex();
      return index !== null && index < store._formService.batiments().length - 1;
    }),
  })),
  withComputed((store) => ({
    finalBatimentsIds: computed(() =>
      store.finalBatiments().features.map((f) => String(f.id)),
    ),
    impactedPdlCount: computed(() => {
      const siteId = store.site()?.id;
      const deletedIds = new Set(store.deletedBatiments().map((diff) => diff.id));
      if (deletedIds.size === 0) return 0;
      return store._pdlsStore
        .pdlListEntities()
        .filter((pdl) =>
          pdl.distribution.items.some(
            (item) =>
              item.siteId === siteId &&
              item.batiments.some((b) => deletedIds.has(b.batimentId)),
          ),
        ).length;
    }),
  })),
  withMethods((store) => ({
    load: (source: ReconfigurationSource): void => {
      patchState(store, {
        isLoaded: true,
        rnbFeatures: source.rnbFeatures,
        adresseListPerRnb: source.adresseListPerRnb,
        selectedRnb: null,
        selectedBatiment: source.selectedBatiment,
      });
    },
    setHoveredRnb: (rnbId: string) => patchState(store, { hoveredRnb: rnbId }),
    clearHoveredRnb: () => patchState(store, { hoveredRnb: null }),
    setSelectedRnb: (rnbId: string) => patchState(store, { selectedRnb: rnbId }),
    clearSelectedRnb: () => patchState(store, { selectedRnb: null }),
    setSelectedBatiment: (batimentId: LayerKey) =>
      patchState(store, { selectedBatiment: batimentId }),
    clearSelectedBatiment: () => patchState(store, { selectedBatiment: null }),

    goToNextStep: (): void => {
      if (store.step() < RECONFIGURATION_TOTAL_STEPS) {
        patchState(store, { step: store.step() + 1 });
      }
    },
    goToPreviousStep: (): void =>
      patchState(store, (s) => ({ step: Math.max(1, s.step - 1) })),
    goToStep: (step: number): void => {
      if (store._siteStore.updateIsPending()) return;
      patchState(store, (s) => ({ step: Math.min(s.step, Math.max(1, step)) }));
    },
    setSuccess: (): void =>
      patchState(store, {
        isSuccess: true,
        successSummary: {
          deletedBatimentNoms: store.deletedBatiments().map((diff) => diff.nom),
          impactedPdlCount: store.impactedPdlCount(),
        },
      }),
  })),
);

export function toRnbFeature(
  emprise: Parameters<typeof Tools.convertToMultiPolygon>[0],
  properties: RNBFeatureProperties,
): Feature<MultiPolygon, RNBFeatureProperties> {
  return feature(Tools.convertToMultiPolygon(emprise), properties);
}
