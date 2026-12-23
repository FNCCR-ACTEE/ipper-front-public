/**
 * Modèles pour les tâches administratives (admin task runs).
 *
 * Endpoints :
 * - POST /api/v1/admin/sites/recompute  → AdminTaskRunCreateResponse
 * - GET  /api/v1/admin/task-runs         → AdminTaskRunListResponse
 * - GET  /api/v1/admin/task-runs/{id}    → AdminTaskRunResponse
 */

/** Statut d'une exécution de tâche admin. */
export type AdminTaskRunStatus = 'pending' | 'running' | 'succeeded' | 'failed';

/** Réponse après création / déclenchement d'une tâche. */
export interface AdminTaskRunCreateResponse {
  runId: string;
  jobId: number | null;
  status: AdminTaskRunStatus;
}

/** Représentation complète d'une exécution de tâche admin. */
export interface AdminTaskRun {
  id: string;
  procrastinateJobId: number | null;
  taskName: string;
  status: AdminTaskRunStatus;
  triggeredById: string | null;
  /** Nom affichable de l'utilisateur ayant déclenché la tâche (fourni par l'API). */
  triggeredByName: string | null;
  result: Record<string, unknown> | null;
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Wrapper pour la liste paginée. */
export interface AdminTaskRunListResponse {
  items: AdminTaskRun[];
}
