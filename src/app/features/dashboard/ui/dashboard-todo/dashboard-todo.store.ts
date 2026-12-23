import { computed, inject } from '@angular/core';
import { signalStore, withComputed, withProps } from '@ngrx/signals';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';
import { OpStore } from '../../../../domains/op/op.store';

export const DashboardTodoStore = signalStore(
  { providedIn: 'root' },
  withProps(() => ({
    _opStore: inject(OpStore),
    _declarationsStore: inject(DeclarationsPerimetreStore),
  })),
  withComputed((store) => ({
    todoList: computed(() => {
      return {
        favorites:
          store._opStore.opFavoriteListEntities().length === 0 &&
          store._declarationsStore.statut()?.declaree !== false,
      };
    }),
  })),
  withComputed((store) => ({
    hasTodo: computed(() => {
      return Object.values(store.todoList()).some((todo) => todo === true);
    }),
  })),
);
