import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { distinctUntilChanged, EMPTY, map, of, pipe, switchMap, tap, timer } from 'rxjs';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import { SiteTableStore } from '@features/site-table/site-table.store';
import { CellKey } from './site-table-edit.model';
import {
  adresseSuggestionSource,
  buildEditRows,
  haveSameIds,
  indexBatimentsById,
} from './site-table-edit.utils';

export const SAVE_STATE_TICK_MS = 30_000;
export const BATIMENTS_LOADING_MIN_DISPLAY_MS = 500;

const NO_SELECTED_SITES: ReadonlySet<string> = new Set();

interface SiteTableEditState {
  lastSavedAt: Date | null;
  now: Date;
  focusRequest: CellKey | null;
  selectedSiteIds: string[];
  adresseRowId: string | null;
}

const createInitialSiteTableEditState = (): SiteTableEditState => ({
  lastSavedAt: null,
  now: new Date(),
  focusRequest: null,
  selectedSiteIds: [],
  adresseRowId: null,
});

export const SiteTableEditStore = signalStore(
  withState(createInitialSiteTableEditState),
  withState({ isBatimentsLoading: false }),
  withProps(() => ({
    _batimentStore: inject(BatimentStore),
    _pdlsStore: inject(PdlsStore),
    _siteStore: inject(SiteStore),
    _siteTableStore: inject(SiteTableStore),
  })),
  withComputed((store) => ({
    batimentsLoadError: store._batimentStore.allBatimentsError,
    batimentsEntityMap: store._batimentStore.batimentsEntityMap,
    isAllBatimentsLoading: store._batimentStore.isAllBatimentsLoading,
    editRows: computed(() =>
      buildEditRows(
        store._siteTableStore.tableRows(),
        indexBatimentsById(store._batimentStore.batimentsEntities()),
        store._siteStore.entityMap(),
      ),
    ),
    isSaving: computed(
      () =>
        store._batimentStore.updateIsPending() ||
        store._siteStore.updateIsPending() ||
        store._siteStore.verifierIsPending(),
    ),
    minutesSinceLastSave: computed(() => {
      const lastSavedAt = store.lastSavedAt();
      if (!lastSavedAt) {
        return null;
      }
      return Math.max(
        0,
        Math.floor((store.now().getTime() - lastSavedAt.getTime()) / 60_000),
      );
    }),
  })),
  withProps((store) => {
    const adressesApi = inject(AdressesApiService);
    const source = computed(() =>
      adresseSuggestionSource(
        store.adresseRowId(),
        store._siteStore.entityMap(),
        indexBatimentsById(store._batimentStore.batimentsEntities()),
        store._batimentStore.batimentsEntities(),
      ),
    );
    return {
      _adresseSuggestions: AdressesUtils.adresseSuggestionsResource({
        enabled: () => store.adresseRowId() !== null,
        references: () => source().references ?? [],
        rnbIds: () => source().rnbIds ?? [],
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
        store.adresseRowId() !== null,
        store._adresseSuggestions,
      ),
    ),
  })),
  withComputed((store) => ({
    _editSiteIds: computed(
      () =>
        new Set(
          store
            .editRows()
            .filter((row) => !row.isSubRow)
            .map((row) => row.id),
        ),
    ),
  })),
  withComputed((store) => ({
    selectedSiteIdSet: computed<ReadonlySet<string>>(
      () => {
        const selectedSiteIds = store.selectedSiteIds();
        if (selectedSiteIds.length === 0) {
          return NO_SELECTED_SITES;
        }
        const editSiteIds = store._editSiteIds();
        return new Set(selectedSiteIds.filter((id) => editSiteIds.has(id)));
      },
      { equal: haveSameIds },
    ),
  })),
  withComputed((store) => ({
    selectedSitesCount: computed(() => store.selectedSiteIdSet().size),
    selectedSitesHavePdl: computed(() => {
      const selectedSiteIds = store.selectedSiteIdSet();
      if (selectedSiteIds.size === 0) {
        return false;
      }
      return store._pdlsStore
        .pdlListEntities()
        .some((pdl) =>
          pdl.distribution.items.some(({ siteId }) => selectedSiteIds.has(siteId)),
        );
    }),
    showBanner: computed(() => store._siteTableStore.isEditMode()),
    showEditTable: computed(
      () =>
        store._siteTableStore.isEditMode() &&
        !store.isAllBatimentsLoading() &&
        !store.batimentsLoadError(),
    ),
  })),
  withMethods((store) => ({
    markSaved: (): void => {
      const savedAt = new Date();
      patchState(store, { lastSavedAt: savedAt, now: savedAt });
    },
    reset: (): void => {
      patchState(store, createInitialSiteTableEditState());
    },
    requestFocus: (cellKey: CellKey): void => {
      patchState(store, { focusRequest: cellKey });
    },
    consumeFocusRequest: (): void => {
      patchState(store, { focusRequest: null });
    },
    toggleSiteSelection: (siteId: string): void => {
      patchState(store, ({ selectedSiteIds }) => ({
        selectedSiteIds: selectedSiteIds.includes(siteId)
          ? selectedSiteIds.filter((id) => id !== siteId)
          : [...selectedSiteIds, siteId],
      }));
    },
    clearSelection: (): void => {
      patchState(store, { selectedSiteIds: [] });
    },
    activateAdresseRow: (rowId: string): void => {
      patchState(store, { adresseRowId: rowId });
    },
    _showBatimentsLoadingAtLeast: rxMethod<boolean>((loading$) => {
      let shownAt = 0;
      return loading$.pipe(
        distinctUntilChanged(),
        switchMap((loading) => {
          if (loading) {
            shownAt = Date.now();
            return of(true);
          }
          const remaining = BATIMENTS_LOADING_MIN_DISPLAY_MS - (Date.now() - shownAt);
          return remaining > 0 ? timer(remaining).pipe(map(() => false)) : of(false);
        }),
        tap((isBatimentsLoading) => patchState(store, { isBatimentsLoading })),
      );
    }),
    _tickWhileSaved: rxMethod<Date | null>(
      pipe(
        switchMap((lastSavedAt) =>
          lastSavedAt
            ? timer(SAVE_STATE_TICK_MS, SAVE_STATE_TICK_MS).pipe(map(() => new Date()))
            : EMPTY,
        ),
        tap((now) => patchState(store, { now })),
      ),
    ),
  })),
  withHooks({
    onInit(store) {
      store._tickWhileSaved(store.lastSavedAt);
      store._showBatimentsLoadingAtLeast(store._batimentStore.isAllBatimentsLoading);
    },
  }),
);
