import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { setAllEntities } from '@ngrx/signals/entities';
import { computed, inject } from '@angular/core';
import { avatarColor } from '@shared/tools/avatar-color.utils';
import { Tools } from '@shared/tools/tools';
import { orderBy } from 'lodash';
import { withEntityResources } from '@angular-architects/ngrx-toolkit';
import { OpApiService } from './op.api';
import { OP, OpFavorite, OpState } from './op.models';

const initialOpState: OpState = {
  selectedOpId: null,
  filterOp: '',
  filterFavorite: '',
  opTree: null,
  isOpTreeLoading: false,
};

export const OpStore = signalStore(
  { providedIn: 'root' },
  withState(initialOpState),
  withProps(() => ({
    _opApiService: inject(OpApiService),
  })),
  withEntityResources((store) => ({
    opFavoriteList: store._opApiService.favoriteListResource,
    opList: store._opApiService.opListResource,
  })),
  withComputed((store) => ({
    opParent: computed(() => {
      return store.opListEntities().find((op) => op.children.length > 0);
    }),
    singleOp: computed(() => {
      const opList = store.opListEntities();
      return opList.length === 1 ? opList[0] : null;
    }),
    selectedOpAcronym: computed(() => {
      const opId = store.selectedOpId();
      let name = '';
      if (
        opId !== null &&
        opId !== undefined &&
        store.opListEntityMap()[opId] !== undefined
      ) {
        name = store.opListEntityMap()[opId].nom;
      }
      return name[0] ?? '';
    }),
    opListOrderedByName: computed(() => {
      const opList = store.opListEntities();
      return orderBy(
        opList,
        [(op: OP) => Tools.normalizeString((op.nom || '').toLowerCase())],
        ['asc'],
      );
    }),
    opFavoriteListOrderedByName: computed(() => {
      const opFavoriteList = store.opFavoriteListEntities();
      return orderBy(
        opFavoriteList,
        [(op: OpFavorite) => Tools.normalizeString((op.nom || '').toLowerCase())],
        ['asc'],
      );
    }),
    opFavoriteListLength: computed(() => store.opFavoriteListEntities().length),
    selectedOpData: computed(() => {
      const opId = store.selectedOpId();
      if (opId !== null && opId !== undefined) {
        return store.opListEntityMap()[opId];
      }
      return null;
    }),
  })),
  withComputed((store) => ({
    selectedOpColor: computed(() => avatarColor(store.selectedOpData()?.nom)),
  })),
  withMethods((store) => ({
    setSelectedOp: (opId: string): void => {
      patchState(store, { selectedOpId: opId });
    },
    saveFavorites: async (favoriteList: string[]): Promise<void> => {
      await store._opApiService.patchOpFavoriteList(favoriteList);
      store._opApiService.favoriteListResource.reload();
    },
    loadOpTree: async (siren: string): Promise<void> => {
      patchState(store, { isOpTreeLoading: true });
      try {
        const opTree = await store._opApiService.getOpTree(siren);
        patchState(store, { opTree });
      } finally {
        patchState(store, { isOpTreeLoading: false });
      }
    },
    reloadOpList: async (): Promise<void> => {
      const opList = await store._opApiService.reloadOpList();
      patchState(store, setAllEntities(opList, { collection: 'opList' }));
    },
  })),
);
