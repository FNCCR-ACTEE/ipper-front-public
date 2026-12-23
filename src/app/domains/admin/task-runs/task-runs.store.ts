import { computed, inject, resource } from '@angular/core';
import { withEntityResources } from '@angular-architects/ngrx-toolkit';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { AdminTaskRun } from './task-runs.models';
import { TaskRunsApiService } from './task-runs.api';

interface TaskRunsState {
  /** Id de l'exécution sélectionnée pour affichage détaillé. */
  selectedRunId: string | undefined;
}

const initialState: TaskRunsState = {
  selectedRunId: undefined,
};

export const TaskRunsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withProps(() => {
    const _taskRunsApiService = inject(TaskRunsApiService);

    const _taskRunsResource = resource<AdminTaskRun[], void>({
      loader: () => _taskRunsApiService.getTaskRuns().then((res) => res.items),
      defaultValue: [],
    });

    return { _taskRunsApiService, _taskRunsResource };
  }),
  withEntityResources((store) => store._taskRunsResource),
  withComputed((store) => ({
    /** Exécution actuellement sélectionnée. */
    selectedRun: computed(() => {
      const selectedId = store.selectedRunId();
      if (selectedId) {
        return store.entityMap()[selectedId] ?? null;
      }
      return null;
    }),
  })),
  withMethods((store) => ({
    /** Sélectionne une exécution. */
    setSelectedRunId: (id: string | undefined): void => {
      patchState(store, { selectedRunId: id });
    },

    /** Recharge la liste. */
    reload: (): void => {
      store._taskRunsResource.reload();
    },

    /** Déclenche le recompute et recharge la liste. */
    async triggerRecompute(): Promise<void> {
      await store._taskRunsApiService.triggerRecomputeSites();
      store._taskRunsResource.reload();
    },
  })),
);
