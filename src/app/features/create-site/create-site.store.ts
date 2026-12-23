import { computed, inject, Signal } from '@angular/core';
import {
  patchState,
  signalStore,
  type,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import {
  addEntity,
  entityConfig,
  removeEntity,
  withEntities,
} from '@ngrx/signals/entities';
import { FeatureCollection } from 'geojson';
import uniqBy from 'lodash/uniqBy';
import isEqualWith from 'lodash/isEqualWith';
import {
  AdresseBan,
  LayerKey,
  Parcelle,
  RNBFeature,
} from '@domains/sites/site-creation.models';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { ParcelleRnbsStore } from '@domains/adresses/parcelle-rnbs.store';
import { regroupRnbIds } from '@domains/sites/rnb-grouping.utils';
import { SiteGeometriesService } from './services/site-geometries.service';

const parcelleEntityConfig = entityConfig({
  entity: type<string>(),
  collection: 'parcelles',
  selectId: (parcelle: string) => parcelle,
});

interface CreateSiteStoreState {
  hoveredRnb: string | null;
  selectedRnb: string | null;
  selectedBatiment: LayerKey | null;
  step: number;
  isSuccess: boolean;
  isCreating: boolean;
  siteId: string | null;
  hasStartedLocalisation: boolean;
}

const initialCreateSiteState: CreateSiteStoreState = {
  hoveredRnb: null,
  selectedRnb: null,
  selectedBatiment: null,
  step: 0,
  isSuccess: false,
  isCreating: false,
  siteId: null,
  hasStartedLocalisation: false,
};

export const CreateSiteStore = signalStore(
  withState(initialCreateSiteState),
  withEntities(parcelleEntityConfig),
  withProps(() => {
    const rnbCacheRef: { current?: RNBFeature[] } = {};
    return {
      _geometryService: inject(SiteGeometriesService),
      _parcelleRnbsStore: inject(ParcelleRnbsStore),
      _rnbCacheRef: rnbCacheRef,
    };
  }),
  withComputed((store) => ({
    rnbFeatures: computed(() =>
      AdressesUtils.toRnbFeatures(
        store.parcellesEntities(),
        store._parcelleRnbsStore.rnbsByParcelle(),
      ),
    ),
    rnbsLoading: computed(() =>
      store._parcelleRnbsStore.isLoading(store.parcellesEntities()),
    ),
    adresseListPerRnb: computed(() =>
      AdressesUtils.toAdresseListPerRnb(
        store.parcellesEntities(),
        store._parcelleRnbsStore.rnbsByParcelle(),
      ),
    ),
  })),
  withComputed((store) => ({
    stepNumber: computed(() => store.step() + 1),
    finalSite: computed<FeatureCollection>(() => {
      const fc = store._geometryService.siteFeatureList();
      return {
        ...fc,
        features: fc.features.map((f) => ({
          ...f,
          properties: { ...f.properties, selected: true },
        })),
      };
    }),
    allAdressOptions: computed(() => {
      const adresseList = store.adresseListPerRnb();
      return uniqBy(
        Array.from(adresseList).flatMap(([, adresses]) =>
          adresses.map((adresse) => AdressesUtils.getAdressOption(adresse)),
        ),
        'value',
      );
    }),
    adressesForRnb: computed(() => {
      const selectedBuilding = store.selectedRnb();
      const adresseList = store.adresseListPerRnb();
      return selectedBuilding !== null ? (adresseList.get(selectedBuilding) ?? []) : [];
    }),
  })),
  withProps((store) => {
    const adressesApi = inject(AdressesApiService);
    return {
      _adresseSuggestions: AdressesUtils.adresseSuggestionsResource({
        enabled: () => store.parcellesEntities().length > 0,
        references: () => store.parcellesEntities(),
        rnbIds: () => [...store.adresseListPerRnb().keys()],
        fetchSuggestions: (query) => adressesApi.getAdresseSuggestions(query),
      }),
    };
  }),
  withComputed((store) => ({
    adresseOptions: computed(() =>
      AdressesUtils.toSuggestionOptions(store._adresseSuggestions.value()),
    ),
    adresseSuggestionsEmpty: computed(() =>
      AdressesUtils.isSuggestionsEmpty(
        store.parcellesEntities().length > 0,
        store._adresseSuggestions,
      ),
    ),
  })),
  withMethods((store) => ({
    setHoveredRnb: (rnbId: string) => patchState(store, { hoveredRnb: rnbId }),
    clearHoveredRnb: () => patchState(store, { hoveredRnb: null }),
    setSelectedRnb: (rnbId: string) => patchState(store, { selectedRnb: rnbId }),
    clearSelectedRnb: () => patchState(store, { selectedRnb: null }),
    setSelectedBatiment: (batimentIndex: LayerKey) =>
      patchState(store, { selectedBatiment: batimentIndex }),
    clearSelectedBatiment: () => patchState(store, { selectedBatiment: null }),
    incrementStep: () => patchState(store, { step: store.step() + 1 }),
    decrementStep: () => patchState(store, (s) => ({ step: Math.max(0, s.step - 1) })),
    goToStepNumber: (stepNumber: number) => {
      if (store.isCreating()) return;
      patchState(store, (s) => ({ step: Math.min(s.step, Math.max(0, stepNumber - 1)) }));
    },
    setIsSuccess: (isSuccess: boolean) => patchState(store, { isSuccess }),
    setIsCreating: (isCreating: boolean) => patchState(store, { isCreating }),
    markLocalisationStarted: () => patchState(store, { hasStartedLocalisation: true }),
    setSiteId: (siteId: string | null) => patchState(store, { siteId }),

    getFormattedAdresse: (banId: string | null): Signal<string | null> => {
      return computed(() => {
        if (banId === null) return null;
        const adresses = store.adresseListPerRnb();
        const adresse = Array.from(adresses).reduce<AdresseBan | null>(
          (result, [, adresseList]) => {
            const found = adresseList.find((a) => a.cleInteropBan === banId);
            return found !== undefined ? found : result;
          },
          null,
        );
        return adresse ? AdressesUtils.formatAdresse(adresse) : null;
      });
    },

    addParcelle: (parcelle: Parcelle): void => {
      store._geometryService.addParcelleToSiteGeometries(parcelle);
      patchState(store, addEntity(parcelle.referenceCadastrale, parcelleEntityConfig));
    },

    removeParcelle: (parcelleId: string): void => {
      patchState(store, removeEntity(parcelleId, parcelleEntityConfig));
      store._geometryService.deleteParcelleFromSiteGeometries(parcelleId);
    },

    splitRnbsIntoGroups: (force = false): string[][] | null => {
      const currentRnbList = store.rnbFeatures();
      patchState(store, { selectedBatiment: null, selectedRnb: null });
      if (isEqualWith(currentRnbList, store._rnbCacheRef.current) && !force) {
        return null;
      }
      store._rnbCacheRef.current = currentRnbList;
      return regroupRnbIds(currentRnbList);
    },
  })),
);
