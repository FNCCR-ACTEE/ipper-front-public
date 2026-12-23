import { HttpClient } from '@angular/common/http';
import { inject, computed } from '@angular/core';
import {
  httpMutation,
  MutationResult,
  withEntityResources,
  withMutations,
} from '@angular-architects/ngrx-toolkit';
import { batimentEvents } from '@domains/batiment/batiment.events';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { on, withEvents } from '@shared/storeFeatures/with-events';
import { siteMutationEvents } from '@domains/sites/sites.events';
import { Dispatcher } from '@ngrx/signals/events';
import {
  ArmoireEclairage,
  ArmoireEclairageCreatePayload,
  ArmoireEclairagePayload,
  ArmoireEclairageUpdate,
} from './models/armoire-eclairage.model';
import { HISTORY_TYPE, HistoryType } from './models/history-type.model';
import { TypeEnergie } from './models/pdl-type-energie.model';
import { PdlExportFilters, PdlPayload, PointDeLivraison } from './models/pdls.model';
import { PdlsApiService } from './pdls.api';
import { pdlEvents, pdlMutationEvents } from './pdls.events';
import {
  getPdlHistoryType,
  getPdlTypeEnergieInfo,
  hasConnectedDistributor,
  isWaterMeter,
} from './pdls.utils';

interface InitialPdlState {
  selectedPdlId: string | null;
  selectedSiteIdList: string[];
  exportLoading: boolean;
}

const initialPdlState: InitialPdlState = {
  selectedPdlId: null,
  selectedSiteIdList: [],
  exportLoading: false,
};

export const PdlsStore = signalStore(
  { providedIn: 'root' },
  withState(() => initialPdlState),
  withProps(() => ({
    _pdlsApi: inject(PdlsApiService),
    _http: inject(HttpClient),
    _dispatcher: inject(Dispatcher),
  })),
  withMethods((store) => ({
    setSelectedPdl: (pdlId: string | null): void => {
      patchState(store, { selectedPdlId: pdlId });
    },
    setSelectedSiteIdList: (siteIds: string[]): void => {
      patchState(store, { selectedSiteIdList: siteIds });
    },
    launchExport: async (filters: PdlExportFilters): Promise<void> => {
      patchState(store, { exportLoading: true });
      try {
        await store._pdlsApi.downloadPdlsExport(filters);
      } finally {
        patchState(store, { exportLoading: false });
      }
    },
  })),
  withEntityResources((store) => ({
    pdlList: store._pdlsApi.pdlListResource,
    typeEnergie: store._pdlsApi.typeEnergieResources,
  })),
  withComputed((store) => ({
    conversionFactorsError: computed(
      () => store._pdlsApi.conversionFactorsResource.error() ?? null,
    ),
    /**
     * `null` : référentiel chargé, ce couple énergie/unité n'y figure pas.
     * `undefined` : référentiel pas encore chargé, ou en erreur
     * (`conversionFactorsError`).
     */
    conversionFactor: computed(() => {
      const factors = store._pdlsApi.conversionFactorsResource;
      const items =
        factors.error() == null && factors.hasValue() ? factors.value().items : null;
      return (typeEnergie: string, unit: string): number | null | undefined => {
        if (items == null) {
          return undefined;
        }
        return (
          items.find((item) => item.typeEnergie === typeEnergie && item.unit === unit)
            ?.facteur ?? null
        );
      };
    }),
    typeEnergiesValue: computed<TypeEnergie[] | undefined>(() =>
      store.typeEnergieEntities(),
    ),
    selectedPdl: computed<PointDeLivraison | null>(() => {
      const id = store.selectedPdlId();
      return id ? (store.pdlListEntityMap()[id] ?? null) : null;
    }),
  })),
  withComputed((store) => ({
    isSelectedPdlWaterMeter: computed(() => {
      const pdl = store.selectedPdl();
      return (
        !!pdl && isWaterMeter(getPdlTypeEnergieInfo(pdl, store.typeEnergieEntities()))
      );
    }),
  })),
  withComputed((store) => ({
    selectedPdlHistoryType: computed<HistoryType | null>(() => {
      const pdl = store.selectedPdl();
      if (!pdl) {
        return null;
      }
      if (store.isSelectedPdlWaterMeter()) {
        return HISTORY_TYPE.CONSOMMATION;
      }
      const typeEnergie = getPdlTypeEnergieInfo(pdl, store.typeEnergieEntities());
      return getPdlHistoryType(
        typeEnergie?.typeReseau ?? '',
        hasConnectedDistributor(pdl),
      );
    }),
  })),
  withComputed((store) => ({
    isLivraisonHistory: computed(
      () => store.selectedPdlHistoryType() === HISTORY_TYPE.LIVRAISON,
    ),
  })),
  withMutations((store) => ({
    create: httpMutation<PdlPayload, PointDeLivraison>({
      request: (payload: PdlPayload) => store._pdlsApi.createPdl(payload),
      onSuccess: () => store._dispatcher.dispatch(pdlEvents.created()),
    }),
    update: httpMutation<PdlPayload, PointDeLivraison>({
      request: (payload: PdlPayload) => store._pdlsApi.updatePdl(payload.id, payload),
      onSuccess: () => store._dispatcher.dispatch(pdlEvents.updated()),
    }),
    delete: httpMutation<string, void>({
      request: (pdlId: string) => store._pdlsApi.deletePdl(pdlId),
      onSuccess: () => store._dispatcher.dispatch(pdlEvents.deleted()),
    }),
    createArmoire: httpMutation<ArmoireEclairageCreatePayload, ArmoireEclairage>({
      request: (payload: ArmoireEclairageCreatePayload) =>
        store._pdlsApi.createArmoire(payload),
      onSuccess: () => store._dispatcher.dispatch(pdlEvents.updated()),
    }),
    updateArmoire: httpMutation<ArmoireEclairageUpdate, ArmoireEclairage>({
      request: (update: ArmoireEclairageUpdate) => store._pdlsApi.updateArmoire(update),
      onSuccess: () => store._dispatcher.dispatch(pdlEvents.updated()),
    }),
  })),
  withMethods((store) => ({
    saveArmoire: (
      pdl: PointDeLivraison,
      payload: ArmoireEclairagePayload,
    ): Promise<MutationResult<ArmoireEclairage>> =>
      pdl.armoire
        ? store.updateArmoire({ armoireId: pdl.armoire.id, payload })
        : store.createArmoire({ ...payload, pdlId: pdl.id }),
  })),
  withEvents((store) => [
    on(batimentEvents.updated, () => store._pdlListReload()),
    on(siteMutationEvents, () => store._pdlListReload()),
    on(pdlMutationEvents, () => store._pdlListReload()),
  ]),
);
