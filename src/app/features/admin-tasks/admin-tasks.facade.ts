import { inject, Injectable } from '@angular/core';
import {
  AdminTaskRun,
  AdminTaskRunStatus,
} from '@domains/admin/task-runs/task-runs.models';
import { NotificationService } from '@shared/components/notification/notification.service';
import { AdminTasksStore } from '@features/admin-tasks/admin-tasks.store';

/**
 * Facade pour les tâches administratives.
 * Fait le pont entre le composant et le store, et orchestre les services UI
 * (notifications).
 */
@Injectable()
export class AdminTasksFacade {
  private readonly _store = inject(AdminTasksStore);
  private readonly _notification = inject(NotificationService);

  // ---- Signaux publics ----

  readonly taskRuns = this._store.taskRuns;
  readonly isLoading = this._store.isLoading;
  readonly error = this._store.error;
  readonly isEmpty = this._store.isEmpty;
  readonly dataTable = this._store.dataTable;

  // ---- Méthodes ----

  /** Déclenche le recalcul des sites. */
  async triggerRecompute(): Promise<void> {
    try {
      await this._store.triggerRecompute();
      this._notification.success({
        description: 'Recalcul des sites déclenché avec succès.',
      });
    } catch {
      this._notification.error({
        description: 'Échec du déclenchement du recalcul.',
      });
    }
  }

  /** Recharge la liste. */
  reload(): void {
    this._store.reload();
  }

  /** Bascule l'affichage du détail d'une exécution. */
  toggleExpand(runId: string): void {
    this._store.toggleExpand(runId);
  }

  // ---- Helpers ----

  /**
   * Libellé affichable de l'utilisateur ayant déclenché la tâche.
   * L'API fournit `triggeredByName` ; on retombe sur l'identifiant si le nom
   * n'est pas disponible (exécutions historiques), puis sur un tiret quand la
   * tâche n'a pas été déclenchée par un utilisateur (exécution système).
   */
  triggeredByLabel(run: AdminTaskRun): string {
    return run.triggeredByName?.trim() || run.triggeredById || '—';
  }

  statusLabel(status: AdminTaskRunStatus): string {
    const labels: Record<AdminTaskRunStatus, string> = {
      pending: 'En attente',
      running: 'En cours',
      succeeded: 'Succès',
      failed: 'Échec',
    };
    return labels[status] ?? status;
  }

  statusBadgeColor(status: AdminTaskRunStatus): 'info' | 'warning' | 'success' | 'error' {
    const colors: Record<AdminTaskRunStatus, 'info' | 'warning' | 'success' | 'error'> = {
      pending: 'info',
      running: 'warning',
      succeeded: 'success',
      failed: 'error',
    };
    return colors[status];
  }
}
