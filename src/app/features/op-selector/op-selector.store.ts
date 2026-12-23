import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { OpStore } from '@domains/op/op.store';
import { Tools } from '@shared/tools/tools';

interface OpSelectorState {
  isOpened: boolean;
  searchQuery: string;
}

const initialState: OpSelectorState = {
  isOpened: false,
  searchQuery: '',
};

export const OpSelectorStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withProps(() => ({
    _opStore: inject(OpStore),
  })),
  withComputed(({ _opStore, searchQuery }) => ({
    selectedOp: _opStore.selectedOpData,
    selectedOpId: _opStore.selectedOpId,
    opFavoriteListLength: _opStore.opFavoriteListLength,
    opList: computed(() => {
      const query = searchQuery();
      const opFavoriteListLength = _opStore.opFavoriteListLength();
      const selectedOpId = _opStore.selectedOpId();
      const list =
        opFavoriteListLength === 0
          ? _opStore.opListOrderedByName()
          : _opStore.opFavoriteListOrderedByName();
      const filtered =
        query === '' ? list : list.filter((op) => Tools.valueIncludesTerm(op.nom, query));
      const selectedOp = filtered.find((op) => op.id === selectedOpId);
      if (!selectedOp) {
        return filtered;
      }
      const rest = filtered.filter((op) => op.id !== selectedOpId);
      return [selectedOp, ...rest];
    }),
  })),
  withMethods((store) => ({
    open: () => patchState(store, { isOpened: true }),
    close: () => patchState(store, { isOpened: false }),
    setSearchQuery: (query: string) => patchState(store, { searchQuery: query }),
    clearSearch: () => patchState(store, { searchQuery: '' }),
  })),
);
