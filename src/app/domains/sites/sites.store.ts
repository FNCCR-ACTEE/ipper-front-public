import { computed, inject } from '@angular/core';
import {
  httpMutation,
  withEntityResources,
  withMutations,
} from '@angular-architects/ngrx-toolkit';
import { ApiBaseService } from '@core/services/api-base.service';
import { SitesApiService } from '@domains/sites/sites.api';
import {
  CreationSiteValues,
  Site,
  SiteBatchDeleteResponse,
  UpdateSiteValues,
} from '@domains/sites/sites.models';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { upsertEntity } from '@ngrx/signals/entities';
import { batimentEvents } from '@domains/batiment/batiment.events';
import { pdlMutationEvents } from '@domains/pdls/pdls.events';
import { on, withEvents } from '@shared/storeFeatures/with-events';
import { Dispatcher } from '@ngrx/signals/events';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, groupBy, mergeMap, pipe, switchMap, tap } from 'rxjs';
import { siteEvents } from './sites.events';

interface SiteState {
  selectedSiteId: string | undefined;
  exportLoading: boolean;
}

const initialSiteState: SiteState = {
  selectedSiteId: undefined,
  exportLoading: false,
};

export const SiteStore = signalStore(
  { providedIn: 'root' },
  withState(initialSiteState),
  withProps(() => ({
    _siteApiService: inject(SitesApiService),
    _dispatcher: inject(Dispatcher),
  })),
  withEntityResources((store) => store._siteApiService.sitesListResource),
  withComputed((store) => ({
    selectedSite: computed(() => {
      const selectedId = store.selectedSiteId();
      if (selectedId) {
        return store.entityMap()[selectedId];
      }
      return null;
    }),
    sitesNotLocated: computed<Site[]>(() =>
      store.entities().filter((site) => site.estNonLocalise),
    ),
    siteHistoryActivities: computed(() => {
      const siteHistoryResource = store._siteApiService.siteHistoryResource;
      return siteHistoryResource.hasValue() ? siteHistoryResource.value() : [];
    }),
    siteHistoryIsLoading: store._siteApiService.siteHistoryResource.isLoading,
    siteHistoryError: store._siteApiService.siteHistoryResource.error,
    isInitialLoading: computed(
      () => store._siteApiService.sitesListResource.status() === 'loading',
    ),
  })),
  withMethods((store) => ({
    setSelectedSiteId: (siteId: string | undefined): void => {
      patchState(store, { selectedSiteId: siteId });
      store._siteApiService.setSelectedSiteId(siteId);
    },
    launchExport: async (): Promise<void> => {
      patchState(store, { exportLoading: true });
      await store._siteApiService.downloadSiteExport();
      patchState(store, { exportLoading: false });
    },
    reload: (): void => {
      store._siteApiService.sitesListResource.reload();
    },
    reloadSiteHistory: (): void => {
      store._siteApiService.siteHistoryResource.reload();
    },
    refreshSite: rxMethod<string>(
      pipe(
        groupBy((siteId) => siteId),
        mergeMap((bySite) =>
          bySite.pipe(
            switchMap((siteId) =>
              store._siteApiService.getSite$(siteId).pipe(catchError(() => EMPTY)),
            ),
          ),
        ),
        tap((site) => {
          patchState(store, upsertEntity(site));
        }),
      ),
    ),
  })),
  withMutations((store) => ({
    create: httpMutation<CreationSiteValues, Site>({
      request: (payload: CreationSiteValues) => store._siteApiService.createSite(payload),
      onSuccess: () => store._dispatcher.dispatch(siteEvents.created()),
    }),
    update: httpMutation<UpdateSiteValues, Site>({
      request: (payload: UpdateSiteValues) => store._siteApiService.updateSite(payload),
      onSuccess: (response) => {
        patchState(store, upsertEntity(response));
        store._dispatcher.dispatch(siteEvents.updated({ siteId: response.id }));
      },
    }),
    verifier: httpMutation<string, Site>({
      request: (siteId: string) => store._siteApiService.verifierSite(siteId),
      onSuccess: (response) => {
        patchState(store, upsertEntity(response));
        store._dispatcher.dispatch(siteEvents.verified());
      },
      onError: (error) => {
        if (ApiBaseService.isHttpError(error, 422)) {
          store._dispatcher.dispatch(siteEvents.verificationBlocked());
        }
        return error;
      },
    }),
    deleteSite: httpMutation<string[], void>({
      request: (pdlsToDelete: string[]) =>
        store._siteApiService.deleteSite(pdlsToDelete, store.selectedSiteId()),
      onSuccess: () => {
        const siteId = store.selectedSiteId();
        store._dispatcher.dispatch(
          siteEvents.deleted({ siteIds: siteId ? [siteId] : [] }),
        );
      },
    }),
    batchDeleteSites: httpMutation<string[], SiteBatchDeleteResponse>({
      request: (siteIds: string[]) => store._siteApiService.batchDeleteSites(siteIds),
      onSuccess: (response) => {
        const siteIds = response.resultats
          .filter(({ statut }) => statut === 'success')
          .map(({ siteId }) => siteId);
        if (siteIds.length > 0) {
          store._dispatcher.dispatch(siteEvents.deleted({ siteIds }));
        }
      },
    }),
  })),
  withEvents((store) => [
    on(batimentEvents.updated, ({ siteId }) => {
      store.refreshSite(siteId);
      if (siteId === store.selectedSiteId()) {
        store.reloadSiteHistory();
      }
    }),
    on(siteEvents.created, () => {
      store.reload();
      store.reloadSiteHistory();
    }),
    on(siteEvents.deleted, ({ siteIds }) => {
      store.reload();
      const selectedSiteId = store.selectedSiteId();
      if (selectedSiteId && siteIds.includes(selectedSiteId)) {
        store.setSelectedSiteId(undefined);
      } else {
        store.reloadSiteHistory();
      }
    }),
    on(siteEvents.updated, ({ siteId }) => {
      if (siteId === store.selectedSiteId()) {
        store.reloadSiteHistory();
      }
    }),
    on(pdlMutationEvents, () => store.reloadSiteHistory()),
  ]),
);
