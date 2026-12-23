import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { firstValueFrom } from 'rxjs';
import {
  AdminTaskRun,
  AdminTaskRunCreateResponse,
  AdminTaskRunListResponse,
} from './task-runs.models';

/**
 * Service API pour les tâches administratives.
 *
 * Endpoints :
 * - POST   /admin/sites/recompute       → trigger recompute
 * - GET    /admin/task-runs              → list runs
 * - GET    /admin/task-runs/{runId}      → single run
 */
@Injectable({ providedIn: 'root' })
export class TaskRunsApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  /** Déclenche le recalcul de tous les champs calculés des sites. */
  public async triggerRecomputeSites(): Promise<AdminTaskRunCreateResponse> {
    return firstValueFrom(
      this._httpClient.post<AdminTaskRunCreateResponse>(
        this._getApiUrl('admin/sites/recompute'),
        {},
      ),
    );
  }

  /** Liste les exécutions récentes, optionnellement filtrées par nom de tâche. */
  public async getTaskRuns(
    limit: number = 20,
    taskName?: string,
  ): Promise<AdminTaskRunListResponse> {
    const params: Record<string, string | number> = { limit };
    if (taskName) {
      params['taskName'] = taskName;
    }
    return firstValueFrom(
      this._httpClient.get<AdminTaskRunListResponse>(this._getApiUrl('admin/task-runs'), {
        params,
      }),
    );
  }

  /** Récupère une exécution précise par son id. */
  public async getTaskRun(runId: string): Promise<AdminTaskRun> {
    return firstValueFrom(
      this._httpClient.get<AdminTaskRun>(this._getApiUrl(`admin/task-runs/${runId}`)),
    );
  }
}
