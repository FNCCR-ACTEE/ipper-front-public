import { HttpClient } from '@angular/common/http';
import { inject, Injectable, resource } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { parseContentDispositionFilename } from '@shared/tools/http.utils';
import { firstValueFrom } from 'rxjs';
import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { OpFormValue } from '@shared/modals/user-modification/user-modification.service';
import {
  RoleChoice,
  USER_ROLE,
  UserRole,
} from '@domains/authentication/authentication.models';
import {
  AdminUser,
  UserOrganisation,
  UserRoleBatchItem,
  UserRolesResponse,
  UsersResponse,
} from './utilisateurs.models';

@Injectable({
  providedIn: 'root',
})
export class UtilisateurApiService {
  private readonly _httpClient = inject(HttpClient);
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;
  private readonly _pageSize = 100;

  public getUsersResource = resource({
    loader: async () => {
      const firstPage = await this._fetchPage(1);
      const allUsers = [...firstPage.items];

      for (let page = 2; page <= firstPage.totalPages; page++) {
        const response = await this._fetchPage(page);
        allUsers.push(...response.items);
      }

      return allUsers;
    },
    defaultValue: [],
  });

  private _fetchPage(page: number): Promise<UsersResponse> {
    return firstValueFrom(
      this._httpClient.get<UsersResponse>(this._getApiUrl('users'), {
        params: { page, pageSize: this._pageSize, parentsOnly: true },
      }),
    );
  }

  public async downloadUsersExport(): Promise<void> {
    const response = await firstValueFrom(
      this._httpClient.get(this._getApiUrl('users/export'), {
        responseType: 'blob',
        observe: 'response',
      }),
    );
    const blob = response.body!;
    const fileName =
      parseContentDispositionFilename(response.headers.get('Content-Disposition')) ??
      this._buildExportFallbackName();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  private _buildExportFallbackName(): string {
    const now = new Date();
    const jj = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const aaaa = now.getFullYear();
    return `export_utilisateurs_${jj}-${mm}-${aaaa}.xlsx`;
  }

  public updateUser(payload: OpFormValue): HttpMutationRequest {
    const opRoles: { opId: string | null; role: UserRole }[] = payload.roles.map(
      (role) => ({
        opId: role.opId,
        role: role.role,
      }),
    );
    const roles = payload.admin
      ? [...opRoles, { opId: null, role: USER_ROLE.IPPER_ADMIN }]
      : opRoles;

    return {
      url: this._getApiUrl(`users/${payload.userId}`),
      method: 'PATCH',
      body: { isActive: payload.isActive, roles },
    };
  }

  public activateUser(userId: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`users/${userId}/activate`),
      method: 'POST',
    };
  }

  public deleteUser(userId: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`users/${userId}`),
      method: 'DELETE',
    };
  }

  public patchUserRole(userId: string, opId: string, role: UserRole): Promise<void> {
    const params = new URLSearchParams({
      userId,
      opId,
      cascadeToDescendants: 'true',
    });
    return firstValueFrom(
      this._httpClient.patch<void>(this._getApiUrl(`user-roles?${params.toString()}`), {
        role,
      }),
    );
  }

  public async patchUserRoles(
    userId: string,
    roles: { opId: string; role: UserRole }[],
  ): Promise<void> {
    const results = await Promise.allSettled(
      roles.map((role) => this.patchUserRole(userId, role.opId, role.role)),
    );
    if (results.some((result) => result.status === 'rejected')) {
      throw new Error('La mise à jour des rôles a échoué');
    }
  }

  public deleteUserRole(userId: string, role: RoleChoice): HttpMutationRequest {
    const params = new URLSearchParams({
      userId,
      opId: role.opId,
      role: role.role,
      cascadeToDescendants: 'true',
    });
    return {
      url: this._getApiUrl(`user-roles?${params.toString()}`),
      method: 'DELETE',
    };
  }

  public getUser(userId: string): Promise<AdminUser> {
    return firstValueFrom(
      this._httpClient.get<AdminUser>(this._getApiUrl(`users/${userId}`)),
    );
  }

  public getUserOrganisation(userId: string): Promise<UserOrganisation> {
    return firstValueFrom(
      this._httpClient.get<UserOrganisation>(
        this._getApiUrl(`users/${userId}/organisation`),
      ),
    );
  }

  public getUserRolesTree(userId: string): Promise<UserRolesResponse> {
    const params = new URLSearchParams({
      userId,
      parentsOnly: 'false',
      responseFormat: 'tree',
    });
    return firstValueFrom(
      this._httpClient.get<UserRolesResponse>(
        this._getApiUrl(`user-roles?${params.toString()}`),
      ),
    );
  }

  public addUserRole(
    userId: string,
    role: RoleChoice,
    cascadeToDescendants: boolean,
  ): HttpMutationRequest {
    const params = new URLSearchParams({
      userId,
      opId: role.opId,
      role: role.role,
      cascadeToDescendants: String(cascadeToDescendants),
    });
    const body: UserRoleBatchItem = {
      opId: role.opId,
      role: role.role,
    };
    return {
      url: this._getApiUrl(`user-roles?${params.toString()}`),
      method: 'POST',
      body,
    };
  }
}
