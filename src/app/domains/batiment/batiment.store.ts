import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import { computed, inject, linkedSignal } from '@angular/core';
import { BatimentApiService } from '@domains/batiment/batiment.api';
import {
  Batiment,
  BatimentListPerSite,
  BatimentListPerSiteMap,
  BatimentResponse,
  UpdateBatimentPayload,
} from '@domains/batiment/batiment.model';
import { OpStore } from '@domains/op/op.store';
import { SiteStore } from '@domains/sites/sites.store';
import {
  patchState,
  signalStore,
  withComputed,
  withLinkedState,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { Dispatcher } from '@ngrx/signals/events';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { on, withEvents } from '@shared/storeFeatures/with-events';
import {
  catchError,
  EMPTY,
  firstValueFrom,
  groupBy,
  map,
  mergeMap,
  pipe,
  switchMap,
  tap,
} from 'rxjs';
import { siteEvents } from '@domains/sites/sites.events';
import { batimentEvents } from './batiment.events';
import { BatimentUtils } from './batiment.utils';

interface BatimentState {
  selectedBatimentId: string | null;
  allBatimentsRequestedOpId: string | null;
}

const initialBatimentState: BatimentState = {
  selectedBatimentId: null,
  allBatimentsRequestedOpId: null,
};

interface BatimentSources {
  selectedSite: BatimentListPerSite | undefined;
  op: BatimentListPerSite[] | undefined;
}

export const BatimentStore = signalStore(
  { providedIn: 'root' },
  withState(initialBatimentState),
  withProps((store) => {
    const _batimentApiService = inject(BatimentApiService);
    const _siteStore = inject(SiteStore);
    const _opStore = inject(OpStore);
    return {
      _batimentApiService,
      _opStore,
      _dispatcher: inject(Dispatcher),
      _siteBatimentsResource: _batimentApiService.createSiteBatimentsResource(() =>
        _siteStore.selectedSiteId(),
      ),
      _opBatimentsResource: _batimentApiService.createAllBatimentsResource(() => {
        const opId = _opStore.selectedOpId();
        return opId && store.allBatimentsRequestedOpId() === opId ? opId : undefined;
      }),
    };
  }),
  withLinkedState((store) => ({
    batimentsEntityMap: linkedSignal<BatimentSources, BatimentListPerSiteMap>({
      source: () => ({
        selectedSite: store._siteBatimentsResource.hasValue()
          ? store._siteBatimentsResource.value()
          : undefined,
        op: store._opBatimentsResource.hasValue()
          ? store._opBatimentsResource.value()
          : undefined,
      }),
      computation: ({ selectedSite, op }, previous) => {
        const entityMap = previous?.value ?? {};
        const selectedSiteBatimentsChanged =
          !!selectedSite && selectedSite !== previous?.source.selectedSite;
        const opBatimentsChanged = !!op && op !== previous?.source.op;

        if (selectedSiteBatimentsChanged && opBatimentsChanged) {
          return BatimentUtils.mergeAllBatiments(
            BatimentUtils.setSiteBatiments(entityMap, selectedSite),
            op,
          );
        }
        if (selectedSiteBatimentsChanged) {
          return BatimentUtils.setSiteBatiments(entityMap, selectedSite);
        }
        if (opBatimentsChanged) {
          return BatimentUtils.mergeAllBatiments(entityMap, op);
        }
        return entityMap;
      },
    }),
  })),
  withComputed((store) => ({
    batimentsEntities: computed(() => Object.values(store.batimentsEntityMap())),
    isLoading: computed(() => store._siteBatimentsResource.isLoading()),
    error: computed(() => store._siteBatimentsResource.error()),
    isAllBatimentsLoading: computed(() => store._opBatimentsResource.isLoading()),
    allBatimentsError: computed(() =>
      store._opBatimentsResource.status() === 'error'
        ? store._opBatimentsResource.error()
        : undefined,
    ),
  })),
  withMethods((store) => ({
    setSelectedbatiment: (batId: string | null): void => {
      patchState(store, { selectedBatimentId: batId });
    },
    reload: () => store._siteBatimentsResource.reload(),
    loadAllBatiments: (): void => {
      const opId = store._opStore.selectedOpId();
      if (opId && store.allBatimentsRequestedOpId() === opId) {
        store._opBatimentsResource.reload();
      } else {
        patchState(store, { allBatimentsRequestedOpId: opId });
      }
    },
    fetchSiteBatiments: async (siteId: string): Promise<Batiment[]> => {
      const response = await firstValueFrom(
        store._batimentApiService.getBatiments$(siteId),
      );
      patchState(store, {
        batimentsEntityMap: BatimentUtils.setSiteBatiments(store.batimentsEntityMap(), {
          id: siteId,
          batiments: response.items,
        }),
      });
      return response.items;
    },
  })),
  withMethods((store) => ({
    loadBatimentsForSites: async (siteIds: string[]): Promise<void> => {
      const uniqueSiteIds = [...new Set(siteIds.filter(Boolean))];
      const missingSiteIds = uniqueSiteIds.filter(
        (siteId) => !store.batimentsEntityMap()[siteId],
      );
      await Promise.all(missingSiteIds.map((siteId) => store.fetchSiteBatiments(siteId)));
    },
    refreshSiteBatiments: rxMethod<string>(
      pipe(
        groupBy((siteId) => siteId),
        mergeMap((bySite) =>
          bySite.pipe(
            switchMap((siteId) =>
              store._batimentApiService.getBatiments$(siteId).pipe(
                map((response): BatimentListPerSite => ({
                  id: siteId,
                  batiments: response.items,
                })),
                catchError(() => EMPTY),
              ),
            ),
          ),
        ),
        tap((list) => {
          patchState(store, {
            batimentsEntityMap: BatimentUtils.setSiteBatiments(
              store.batimentsEntityMap(),
              list,
            ),
          });
        }),
      ),
    ),
    upsertBatiment: (batiment: BatimentResponse): void => {
      const current = store.batimentsEntityMap()[batiment.siteId];
      if (current) {
        patchState(store, {
          batimentsEntityMap: BatimentUtils.setSiteBatiments(
            store.batimentsEntityMap(),
            BatimentUtils.replaceBatiment(current, batiment),
          ),
        });
      }
    },
  })),
  withMutations((store) => ({
    update: httpMutation<UpdateBatimentPayload, BatimentResponse>({
      request: (payload: UpdateBatimentPayload) =>
        store._batimentApiService.updateBatiment(payload),
      onSuccess: (response) => {
        store.upsertBatiment(response);
        store._dispatcher.dispatch(
          batimentEvents.updated({ siteId: response.siteId, batimentId: response.id }),
        );
      },
    }),
  })),
  withEvents((store) => [
    on(batimentEvents.updated, ({ siteId }) => {
      store.refreshSiteBatiments(siteId);
    }),
    on(siteEvents.updated, () => store.reload()),
  ]),
);
