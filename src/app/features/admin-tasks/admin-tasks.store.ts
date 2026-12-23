import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { TaskRunsStore } from '@domains/admin/task-runs/task-runs.store';
import { AdminTaskRun } from '@domains/admin/task-runs/task-runs.models';

interface AdminTasksFeatureState {
  /** Id de l'exécution actuellement expansée (détail visible). */
  expandedRunId: string | null;
}

const initialState: AdminTasksFeatureState = {
  expandedRunId: null,
};

/**
 * Construit une ligne de détail (sub-row) pour une exécution de tâche.
 */
function buildDetailSubRow(
  run: AdminTaskRun,
): ActeeDataTableDataConfiguration<AdminTaskRun> {
  return {
    id: `${run.id}-detail`,
    data: run,
    isSubRow: true,
  };
}

export const AdminTasksStore = signalStore(
  // ❌ NO providedIn: 'root' — local feature wrapper
  withState(initialState),
  withProps(() => ({
    _taskRunsStore: inject(TaskRunsStore),
  })),

  withComputed((store) => ({
    /** Exécutions de tâches (source : store domaine). */
    taskRuns: store._taskRunsStore.entities,
    /** Indique si la liste est en cours de chargement. */
    isLoading: store._taskRunsStore.isLoading,
    /** Erreur éventuelle lors du chargement. */
    error: store._taskRunsStore.error,
    /** Indique si la liste est vide, une fois le chargement terminé. */
    isEmpty: computed(
      () =>
        !store._taskRunsStore.isLoading() && store._taskRunsStore.entities().length === 0,
    ),
  })),

  withComputed((store) => ({
    /** Liste triée par date de création décroissante. */
    sortedRuns: computed(() =>
      [...store._taskRunsStore.entities()].sort((a, b) => {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }),
    ),
  })),

  withComputed((store) => ({
    /**
     * Données formatées pour le actee-data-table avec expand.
     * Intercale les sous-lignes de détail pour l'exécution expansée.
     */
    dataTable: computed<ActeeDataTableDataConfiguration<AdminTaskRun>[]>(() => {
      const expandedId = store.expandedRunId();
      const runs = store.sortedRuns();

      return runs.flatMap((run) => {
        const parentRow: ActeeDataTableDataConfiguration<AdminTaskRun> = {
          id: run.id,
          data: run,
          isExpanded: expandedId === run.id,
        };

        if (expandedId === run.id) {
          return [parentRow, buildDetailSubRow(run)];
        }
        return [parentRow];
      });
    }),
  })),

  withMethods((store) => ({
    /** Bascule l'affichage du détail d'une exécution. */
    toggleExpand: (runId: string): void => {
      const current = store.expandedRunId();
      patchState(store, { expandedRunId: current === runId ? null : runId });
    },

    /** Recharge la liste des exécutions. */
    reload: (): void => {
      store._taskRunsStore.reload();
    },

    /** Déclenche le recompute et recharge la liste. */
    async triggerRecompute(): Promise<void> {
      await store._taskRunsStore.triggerRecompute();
    },
  })),
);
