import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { Tools } from '@shared/tools/tools';
import { firstValueFrom, map } from 'rxjs';
import { AuditListResponse } from '../admin.models';
import { HttpLog, HttpLogsListParams } from './http-logs.models';

@Injectable({ providedIn: 'root' })
export class HttpLogsApiService {
  private _httpClient = inject(HttpClient);
  private _getApiUrl = ApiBaseService.buildApiUrl;

  public async getHttpLogs(filters: HttpLogsListParams): Promise<HttpLog[]> {
    return firstValueFrom(
      this._httpClient
        .get<AuditListResponse<HttpLog>>(this._getApiUrl('audits/http-logs'), {
          params: Tools.buildHttpParams(filters),
        })
        .pipe(map((response) => response.items)),
    );
  }

  public async previewCleanup(retentionDays: number): Promise<number> {
    const retentionDate = this._calculateRetentionDate(retentionDays);
    const response = await firstValueFrom(
      this._httpClient.get<AuditListResponse<HttpLog>>(
        this._getApiUrl('audits/http-logs'),
        {
          params: Tools.buildHttpParams({
            page: 1,
            page_size: 1,
            end_date: retentionDate.toISOString(),
          }),
        },
      ),
    );
    return response.total;
  }

  public async deleteHttpLogs(retentionDays: number): Promise<void> {
    await firstValueFrom(
      this._httpClient.delete<void>(this._getApiUrl('audits/http-logs/cleanup'), {
        params: Tools.buildHttpParams({ retention_days: retentionDays }),
      }),
    );
  }

  private _calculateRetentionDate(retentionDays: number): Date {
    const date = new Date();
    if (retentionDays === 0) {
      return date;
    }
    date.setDate(date.getDate() - retentionDays);
    return date;
  }
}
