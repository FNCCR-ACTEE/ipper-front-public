import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { centroid, feature, featureCollection } from '@turf/turf';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { ParcelleRnbsStore } from '@domains/adresses/parcelle-rnbs.store';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { Parcelle } from '@domains/sites/site-creation.models';
import { SiteStore } from '@domains/sites/sites.store';
import { Usage } from '@shared/tools/usages.utils';
import { ReconfigurationParcellesFormService } from './reconfiguration-parcelles.form';
import {
  ParcelleDeletionImpact,
  RecapField,
  ReconfigurationParcellesState,
  SiteRecap,
} from './reconfiguration-parcelles.models';
import {
  formatAdresseSelection,
  isBatimentOnParcelles,
  toParcelleChanges,
  toParcelleDeletionImpact,
} from './reconfiguration-parcelles.utils';

function toRecapField<T>(initial: T, current: T): RecapField<T> {
  return { initial, current, modified: initial !== current };
}

const initialState: ReconfigurationParcellesState = {
  step: 1,
  isLoaded: false,
  isSuccess: false,
  parcelleShapes: {},
};

export const ReconfigurationParcellesStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _siteStore: inject(SiteStore),
    _pdlsStore: inject(PdlsStore),
    _formService: inject(ReconfigurationParcellesFormService),
    _parcelleRnbsStore: inject(ParcelleRnbsStore),
  })),
  withProps((store) => {
    const adressesApi = inject(AdressesApiService);
    return {
      _adresseSuggestions: AdressesUtils.adresseSuggestionsResource({
        enabled: () => store._formService.parcelles().length > 0,
        references: () => store._formService.parcelles(),
        rnbIds: () => [],
        fetchSuggestions: (query) => adressesApi.getAdresseSuggestions(query),
      }),
    };
  }),
  withComputed((store) => ({
    site: store._siteStore.selectedSite,
    siteLoaded: computed(() => !!store._siteStore.selectedSite()),
    initialMapCenter: computed((): [number, number] | null => {
      const emprise = store._siteStore.selectedSite()?.emprise;
      return emprise
        ? (centroid(emprise).geometry.coordinates as [number, number])
        : null;
    }),
    siteFeatureList: computed(() =>
      featureCollection(
        store._formService
          .parcelles()
          .map((reference) => store.parcelleShapes()[reference])
          .filter((shape) => shape !== undefined),
      ),
    ),
    rnbFeatures: computed(() =>
      AdressesUtils.toRnbFeatures(
        store._formService.parcelles(),
        store._parcelleRnbsStore.rnbsByParcelle(),
      ),
    ),
    rnbsLoading: computed(() =>
      store._parcelleRnbsStore.isLoading(store._formService.parcelles()),
    ),
    removedParcelleShapes: computed(() => {
      const parcelles = new Set(store._formService.parcelles());
      return store._formService
        .initialParcelles()
        .filter((reference) => !parcelles.has(reference))
        .map((reference) => store.parcelleShapes()[reference])
        .filter((shape) => shape !== undefined);
    }),
    pendingParcelles: computed(() =>
      [
        ...new Set([
          ...store._formService.initialParcelles(),
          ...store._formService.parcelles(),
        ]),
      ].filter((reference) => store.parcelleShapes()[reference] === undefined),
    ),
    adresseOptions: computed(() =>
      AdressesUtils.toSuggestionOptions(store._adresseSuggestions.value()),
    ),
    _pdlIdsByBatimentId: computed(() => {
      const siteId = store._siteStore.selectedSite()?.id;
      const pdlIdsByBatimentId = new Map<string, Set<string>>();
      for (const pdl of store._pdlsStore.pdlListEntities()) {
        pdl.distribution.items
          .filter((item) => item.siteId === siteId)
          .flatMap((item) => item.batiments)
          .forEach(({ batimentId }) => {
            const pdlIds = pdlIdsByBatimentId.get(batimentId) ?? new Set<string>();
            pdlIdsByBatimentId.set(batimentId, pdlIds.add(pdl.id));
          });
      }
      return pdlIdsByBatimentId;
    }),
    adresseSuggestionsEmpty: computed(() =>
      AdressesUtils.isSuggestionsEmpty(
        store._formService.parcelles().length > 0,
        store._adresseSuggestions,
      ),
    ),
  })),
  withComputed((store) => ({
    initialAdresse: computed(() => {
      const site = store.site();
      if (site?.adressePrincipale)
        return AdressesUtils.formatAdresse(site.adressePrincipale);
      return site?.adresseManuelle ?? '';
    }),
    _adresseLabels: computed(
      () => new Map(store.adresseOptions().map((option) => [option.value, option.label])),
    ),
  })),
  withComputed((store) => ({
    _currentAdresse: computed(() => {
      const labels = new Map(store._adresseLabels());
      const banId = store.site()?.adressePrincipale?.cleInteropBan;
      if (banId) labels.set(banId, store.initialAdresse());
      return formatAdresseSelection(
        store._formService.form.adressePrincipale().value(),
        labels,
      );
    }),
    parcelleChanges: computed(() =>
      toParcelleChanges(
        store._formService.initialParcelles(),
        store._formService.parcelles(),
      ),
    ),
  })),
  withComputed((store) => ({
    hasRemovedParcelles: computed(() =>
      store.parcelleChanges().some((change) => change.status === 'supprimee'),
    ),
    siteRecap: computed((): SiteRecap => {
      const site = store.site();
      const value = store._formService.form().value();
      const nom = toRecapField(site?.nom ?? '', value.nom);
      const adresse = toRecapField(store.initialAdresse(), store._currentAdresse());
      const usage = toRecapField<Usage | ''>(
        site?.usagePrincipal ?? '',
        value.usagePrincipal,
      );
      const parcelles = store.parcelleChanges();
      const parcellesModified = parcelles.some((change) => change.status !== 'conservee');
      return {
        nom,
        adresse,
        usage,
        parcelles,
        parcellesCount: store._formService.parcelles().length,
        parcellesModified,
        isModified:
          nom.modified || adresse.modified || usage.modified || parcellesModified,
      };
    }),
    parcelleDeletionImpacts: computed((): Record<string, ParcelleDeletionImpact> => {
      const batiments = store._formService.batiments();
      return Object.fromEntries(
        store._formService
          .parcelles()
          .filter((reference) => store.parcelleShapes()[reference] !== undefined)
          .map((reference) => [
            reference,
            toParcelleDeletionImpact(
              reference,
              store.parcelleShapes()[reference],
              batiments,
              store._pdlIdsByBatimentId(),
            ),
          ]),
      );
    }),
    keptBatiments: computed(() =>
      store._formService
        .batiments()
        .filter(
          (batiment) => !isBatimentOnParcelles(batiment, store.removedParcelleShapes()),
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
  })),
  withComputed((store) => ({
    finalBatiments: computed(() =>
      featureCollection(
        [
          ...BatimentFormUtils.toBatimentFeatureList(store.keptBatiments()).values(),
        ].flat(),
      ),
    ),
  })),
  withComputed((store) => ({
    finalBatimentsIds: computed(() =>
      store.finalBatiments().features.map((f) => String(f.id)),
    ),
  })),
  withMethods((store) => ({
    setLoaded: (): void => patchState(store, { isLoaded: true }),
    setSuccess: (): void => patchState(store, { isSuccess: true }),
    addParcelleShapes: (parcelles: Parcelle[]): void =>
      patchState(store, (state) => ({
        parcelleShapes: {
          ...state.parcelleShapes,
          ...Object.fromEntries(
            parcelles.map((parcelle) => [
              parcelle.referenceCadastrale,
              feature(parcelle.geom, { parcelleId: parcelle.referenceCadastrale }),
            ]),
          ),
        },
      })),
    goToNextStep: (): void =>
      patchState(store, (state) => ({
        step: state.step + 1,
      })),
    goToPreviousStep: (): void =>
      patchState(store, (state) => ({ step: state.step - 1 })),
    goToStep: (step: number): void => {
      if (store._siteStore.updateIsPending()) return;
      patchState(store, (state) => ({ step: Math.min(state.step, Math.max(1, step)) }));
    },
  })),
);
