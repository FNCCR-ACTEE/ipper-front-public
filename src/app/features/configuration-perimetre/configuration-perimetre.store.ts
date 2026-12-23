import { computed, inject } from '@angular/core';
import { httpMutation, withMutations } from '@angular-architects/ngrx-toolkit';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { OpStore } from '@domains/op/op.store';
import { OP } from '@domains/op/op.models';
import { orderBy } from 'lodash';
import { Tools } from '@shared/tools/tools';
import { OpApiService } from '@domains/op/op.api';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';

const flattenDescendants = (op: OP): OP[] =>
  (op.children ?? []).flatMap((child) => [child, ...flattenDescendants(child)]);

interface ConfigurationPerimetreState {
  searchQuery: string;
}

const configurationPerimetreInitialState: ConfigurationPerimetreState = {
  searchQuery: '',
};

export const ConfigurationPerimetreStore = signalStore(
  withState(configurationPerimetreInitialState),
  withProps(() => ({
    _opStore: inject(OpStore),
    _opApi: inject(OpApiService),
    _declarationsStore: inject(DeclarationsPerimetreStore),
  })),
  withComputed((store) => ({
    selectedOpId: computed(() => store._opStore.selectedOpId()),
    declaree: computed(() => store._declarationsStore.statut()?.declaree ?? null),
    isDeclarationStatusResolved: computed(() =>
      store._declarationsStore.isStatutResolved(),
    ),
  })),
  withComputed((store) => ({
    op: computed(() => store._opStore.opTree()),
    allChildren: computed(() => {
      const tree = store._opStore.opTree();
      return tree ? flattenDescendants(tree) : [];
    }),
  })),
  withComputed((store) => ({
    children: computed(() => {
      const query = store.searchQuery();
      const children = orderBy(store.allChildren(), [
        (op: OP) => Tools.normalizeString((op.nom || '').toLowerCase()),
      ]);
      if (query === '') {
        return children;
      }
      return children.filter(
        (op) =>
          Tools.valueIncludesTerm(op.nom, query) || Tools.valueIncludesTerm(op.id, query),
      );
    }),
    enfantsCibles: computed(() => store.allChildren().map((op) => op.id)),
  })),
  withMutations((store) => ({
    validateDeclarationEnfants: httpMutation<string[], void>({
      request: (enfantsCibles) => {
        const opId = store._opStore.selectedOpId() as string;
        return store._opApi.validateDeclarationEnfant({ opId, enfantsCibles });
      },
    }),
  })),
  withMethods((store) => ({
    loadTree: (opId: string): Promise<void> => store._opStore.loadOpTree(opId),
    reloadOpList: (): Promise<void> => store._opStore.reloadOpList(),
    setSearchQuery: (query: string): void => {
      patchState(store, { searchQuery: query });
    },
  })),
);
