import { inject, Injectable, resource } from '@angular/core';
import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';

import { ApiBaseService } from '@core/services/api-base.service';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
  UserRole,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { AdminUser } from '@domains/admin/utilisateurs/utilisateurs.models';
import { OpStore } from '@domains/op/op.store';
import { OpTeam } from './team-management.models';
import { RevoqueAccessPayload } from './team-permission.model';
@Injectable({
  providedIn: 'root',
})
export class TeamManagementApiService {
  private _httpClient = inject(HttpClient);
  private _getApiUrl = ApiBaseService.buildApiUrl;
  private _opStore = inject(OpStore);
  private _authStore = inject(AuthenticationStore);
  private _selectedOpId = this._opStore.selectedOpId;

  public readonly teamMembersResource = resource({
    params: () => {
      const opId = this._selectedOpId();
      if (
        !opId ||
        !this._authStore.hasPermissions(
          PERMISSION_MODULE.GESTION_EQUIPE,
          PERMISSION_ACTION.READ,
          opId,
        )
      ) {
        return undefined;
      }
      return opId;
    },
    loader: () => this.getUsers(),
    defaultValue: [] as AdminUser[],
  });

  public readonly opTeamResource = resource({
    params: () => this._selectedOpId() ?? undefined,
    loader: ({ params: opId }) => this.getOpTeam(opId),
  });

  private get _opId(): string {
    const opId = this._selectedOpId();
    if (opId !== null) {
      return opId;
    }
    throw new Error(`No OP selected!`);
  }

  public async getUsers(): Promise<AdminUser[]> {
    return firstValueFrom(
      this._httpClient
        .get<{ items: AdminUser[]; total: number }>(this._getApiUrl('users'), {
          params: { opId: this._opId, pageSize: 100 },
        })
        .pipe(map((response) => response.items)),
    );
  }

  public getOpTeam(opId: string): Promise<OpTeam> {
    return firstValueFrom(
      this._httpClient.get<OpTeam>(this._getApiUrl(`organismes-publics/${opId}/equipe`)),
    );
  }

  public patchUserRoleForOp(
    userId: string,
    role: UserRole | string,
  ): HttpMutationRequest {
    return {
      url: this._getApiUrl('user-roles'),
      method: 'PATCH',
      params: { userId, opId: this._opId, cascadeToDescendants: true },
      body: { role },
    };
  }

  public deleteUserRoleForOp(userId: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`users/${userId}`),
      method: 'DELETE',
    };
  }

  public revoqueAccess(payload: RevoqueAccessPayload): HttpMutationRequest {
    return {
      url: this._getApiUrl(`user-roles`),
      method: 'DELETE',
      params: new HttpParams({ fromObject: payload }),
    };
  }
}
