import { HttpClient } from '@angular/common/http';
import { inject, Injectable, resource } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { firstValueFrom } from 'rxjs';
import {
  EMPTY_USER_PERMISSIONS_MATRIX,
  UserPermissionsMatrixResponse,
} from './user-permissions.models';

@Injectable({
  providedIn: 'root',
})
export class UserPermissionsApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  public readonly userPermissionsMatrixResource = resource({
    loader: () => this.getUserPermissionsMatrix(),
    defaultValue: EMPTY_USER_PERMISSIONS_MATRIX,
  });

  public async getUserPermissionsMatrix(): Promise<UserPermissionsMatrixResponse> {
    return firstValueFrom(
      this._httpClient.get<UserPermissionsMatrixResponse>(
        this._getApiUrl('user-permissions/matrix'),
      ),
    );
  }
}
