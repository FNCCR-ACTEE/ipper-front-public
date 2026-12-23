import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withProps, withState } from '@ngrx/signals';
import { OpStore } from '@domains/op/op.store';
import { Tools } from '@shared/tools/tools';

interface OrganismesPublicsState {
  searchQuery: string;
}

const initialState: OrganismesPublicsState = {
  searchQuery: '',
};

export const OrganismesPublicsStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _opStore: inject(OpStore),
  })),
  withComputed(({ _opStore, searchQuery }) => ({
    opList: computed(() => {
      const query = searchQuery();
      const opFavoriteListLength = _opStore.opFavoriteListLength();
      const list =
        opFavoriteListLength === 0 ? _opStore.opListEntities() : _opStore.opFavoriteListEntities();
      if (query === '') {
        return list;
      }
      return list.filter((op) => Tools.valueIncludesTerm(op.nom, query));
    }),
  })),
  withMethods((store) => ({
    setSearchQuery: (query: string) => patchState(store, { searchQuery: query }),
    clearSearch: () => patchState(store, { searchQuery: '' }),
  })),
);
