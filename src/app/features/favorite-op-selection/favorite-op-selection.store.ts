import { computed, effect, inject } from '@angular/core';
import {
  signalStore,
  withProps,
  withState,
  withComputed,
  withMethods,
  patchState,
  withHooks,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';
import { Tools } from '@shared/tools/tools';
import { OpStore } from '../../domains/op/op.store';
import { OP } from '../../domains/op/op.models';

interface FavoriteOpSelectionState {
  searchQuery: string;
  selectedFavoriteList: string[];
  isOpened: boolean;
  position: 'left' | 'right';
}

const initialState: FavoriteOpSelectionState = {
  searchQuery: '',
  selectedFavoriteList: [],
  isOpened: false,
  position: 'left',
};

export const FavoriteOpSelectionStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withProps(() => ({
    _opStore: inject(OpStore),
  })),
  withComputed(({ _opStore, searchQuery, selectedFavoriteList }) => ({
    opList: computed(() => {
      const search = searchQuery();
      const opListOrdered = _opStore.opListOrderedByName();
      if (search === '') {
        return opListOrdered;
      }
      return opListOrdered.filter((op: OP) => Tools.valueIncludesTerm(op.nom, search));
    }),
    userFavoritesLength: computed(() => selectedFavoriteList().length),
    userFavorites: selectedFavoriteList,
    parentOp: _opStore.opParent,
    isAllFavoriteSelected: computed(
      () => selectedFavoriteList().length === _opStore.opListEntities().length,
    ),
  })),
  withMethods((store, _opStore = inject(OpStore)) => ({
    syncFavorites: (): void => {
      const favoriteIds = _opStore.opFavoriteListEntities().map((fav) => fav.id);
      patchState(store, { selectedFavoriteList: favoriteIds });
    },
  })),
  withMethods((store, _opStore = inject(OpStore)) => ({
    toggleOpFavoriteSelection: async (position?: 'left' | 'right') => {
      const opened = store.isOpened();
      if (opened) {
        store.syncFavorites();
      }
      if (position !== undefined) {
        patchState(store, { position: position });
      }
      await Tools.nextDomUpdate();
      patchState(store, { isOpened: !opened });
    },
    isFavorite: (opId: string) => store.selectedFavoriteList().includes(opId),
    saveFavoriteList: rxMethod<void>(
      pipe(
        switchMap(() => _opStore.saveFavorites(store.userFavorites())),
        tap(() => store.syncFavorites()),
      ),
    ),
    setSearchQuery: (query: string): void => {
      patchState(store, { searchQuery: query });
    },
    addFavorite: (opId: string): void => {
      patchState(store, (state) => ({
        selectedFavoriteList: [...state.selectedFavoriteList, opId],
      }));
    },
    removeFavorite: (opId: string): void => {
      patchState(store, (state) => ({
        selectedFavoriteList: state.selectedFavoriteList.filter((id) => id !== opId),
      }));
    },
    selectAll: (): void => {
      patchState(store, () => ({
        selectedFavoriteList: _opStore.opListEntities().map((op) => op.id),
      }));
    },
    resetFavorites: (): void => {
      patchState(store, () => ({ selectedFavoriteList: [] }));
    },
  })),
  withHooks((store) => ({
    onInit() {
      effect(() => store.syncFavorites());
    },
  })),
);
