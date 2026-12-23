import { HttpClient } from '@angular/common/http';
import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { inject, Injectable, resource } from '@angular/core';
import { ApiBaseService } from '@core/services/api-base.service';
import { firstValueFrom, map, Observable } from 'rxjs';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { isRecord, readString } from '@shared/tools/record.utils';
import { Tools } from '@shared/tools/tools';
import {
  DeclarationEnfantResponse,
  DemandeAccesPayload,
  GetOpFavoriteListResponse,
  GetOpListResponse,
  MyDemandeAcces,
  OP,
  OpSearchHit,
  OrganizationListVerificationResponse,
  OrganizationVerificationResponse,
  PatchOpFavoriteListResponse,
  VerifiedOp,
} from './op.models';

@Injectable({
  providedIn: 'root',
})
export class OpApiService {
  private _httpClient = inject(HttpClient);
  private _getApiUrl = ApiBaseService.buildApiUrl;
  private _currentUserId = inject(AuthenticationStore).connectedUserId;
  public readonly favoriteListResource = resource({
    params: () => {
      const userId = this._currentUserId();
      if (!userId) return undefined;
      return { userId };
    },
    loader: async () => {
      const response = await this.getFavoriteList();
      return response.favorites;
    },
    defaultValue: [],
  });
  public readonly opListResource = resource({
    params: () => {
      const userId = this._currentUserId();
      if (!userId) return undefined;
      return { userId };
    },
    loader: async () => {
      const response = await this.getOpList();
      return this.flatOpList(response);
    },
    defaultValue: [],
  });

  public getFavoriteList(): Promise<GetOpFavoriteListResponse> {
    return firstValueFrom(
      this._httpClient.get<GetOpFavoriteListResponse>(
        this._getApiUrl('user-favorites/mine'),
      ),
    );
  }

  public getOpList(): Promise<GetOpListResponse> {
    return firstValueFrom(
      this._httpClient.get<GetOpListResponse>(this._getApiUrl('user-roles/mine'), {
        params: { responseFormat: 'tree', parentsOnly: false },
      }),
    );
  }

  public patchOpFavoriteList(opIds: string[]): Promise<PatchOpFavoriteListResponse> {
    return firstValueFrom(
      this._httpClient.put<PatchOpFavoriteListResponse>(
        this._getApiUrl('user-favorites/mine'),
        { opIds },
      ),
    );
  }

  public getOp(siren: string): Promise<OP> {
    return firstValueFrom(
      this._httpClient.get<OP>(ApiBaseService.buildApiUrl(`organismes-publics/${siren}`)),
    );
  }

  public getOpTree(siren: string): Promise<OP> {
    return firstValueFrom(
      this._httpClient.get<OP>(
        ApiBaseService.buildApiUrl(`organismes-publics/${siren}/tree`),
      ),
    );
  }

  public flatOpList(opList: GetOpListResponse): OP[] {
    return opList.organismes.flatMap((op) => [
      op,
      ...(op.children ?? []).flatMap((child) => [child, ...(child.children ?? [])]),
    ]);
  }

  public async reloadOpList(): Promise<OP[]> {
    if (!this._currentUserId()) return [];
    const response = await this.getOpList();
    return this.flatOpList(response);
  }

  public lookupOrganismes$(term: string): Observable<OpSearchHit[]> {
    const siren = Tools.normalizeSiren(term);
    if (/^\d{9}$/.test(siren)) {
      return this._httpClient
        .get<OrganizationVerificationResponse>(
          ApiBaseService.buildApiUrl(`organismes-publics/verify/${siren}`),
        )
        .pipe(map((verification) => readVerifiedOrganisme(verification, siren)));
    }
    return this._httpClient
      .get<unknown>(this._getApiUrl('organismes-publics/search'), {
        params: { q: term, limit: OP_SEARCH_LIMIT },
      })
      .pipe(map((body) => readOpSearchHits(body)));
  }

  public verifyOrganization(siren: string): Promise<OrganizationVerificationResponse> {
    return firstValueFrom(
      this._httpClient.get<OrganizationVerificationResponse>(
        ApiBaseService.buildApiUrl(`organismes-publics/verify/${siren}`),
      ),
    );
  }

  public verifyOrganizationList(sirenList: string[]): Promise<VerifiedOp[]> {
    return firstValueFrom(
      this._httpClient
        .post<OrganizationListVerificationResponse>(
          ApiBaseService.buildApiUrl(`organismes-publics/verify`),
          {
            sirens: sirenList,
          },
        )
        .pipe(map((response) => response.results)),
    );
  }

  public async demandeAcces(
    droitsValues: DemandeAccesPayload[],
    cguAccepted: boolean,
  ): Promise<void> {
    const payload = {
      demandes: droitsValues.map((d) => ({ ...d, opName: undefined })),
      cguAccepted,
    };
    return firstValueFrom(
      this._httpClient.post<void>(this._getApiUrl('demandes-acces'), payload),
    );
  }

  public getMyDemandesAcces(): Promise<MyDemandeAcces[]> {
    return firstValueFrom(
      this._httpClient.get<MyDemandeAcces[]>(this._getApiUrl('demandes-acces/mine')),
    );
  }

  public async checkDeclarationEnfants(opId: string): Promise<DeclarationEnfantResponse> {
    return firstValueFrom(
      this._httpClient.get<DeclarationEnfantResponse>(
        this._getApiUrl(`declarations-op-enfants/${opId}/status`),
      ),
    );
  }

  public validateDeclarationEnfant(payload: {
    opId: string;
    enfantsCibles: string[];
  }): HttpMutationRequest {
    return {
      url: this._getApiUrl('declarations-op-enfants'),
      method: 'POST',
      body: payload,
    };
  }
}

const OP_SEARCH_LIMIT = 10;
const UNEXPECTED_SEARCH_RESPONSE = 'Réponse inattendue de GET /organismes-publics/search';

/**
 * Contrat de `GET /organismes-publics/search` :
 * `[{ id, nom, typeOp, siren }]`.
 * `id` est la clé primaire et contient le SIREN (9 chiffres, ou `U` + 8 chiffres).
 * `siren` est l'alias de `id` : les deux valeurs sont identiques pour chaque typeOp.
 */
export function readOpSearchHits(body: unknown): OpSearchHit[] {
  if (!Array.isArray(body)) {
    throw new Error(UNEXPECTED_SEARCH_RESPONSE);
  }
  return body.map((item) => {
    if (!isRecord(item)) {
      throw new Error(UNEXPECTED_SEARCH_RESPONSE);
    }
    const siren = readString(item, ['siren']);
    const id = readString(item, ['id']);
    const nom = readString(item, ['nom']);
    const normalizedSiren = siren ? Tools.normalizeSiren(siren) : '';
    const normalizedId = id ? Tools.normalizeSiren(id) : '';
    if (
      !nom ||
      (!normalizedSiren && !normalizedId) ||
      (normalizedSiren && normalizedId && normalizedSiren !== normalizedId)
    ) {
      throw new Error(UNEXPECTED_SEARCH_RESPONSE);
    }
    return { siren: normalizedSiren || normalizedId, nom };
  });
}

export function readVerifiedOrganisme(
  verification: OrganizationVerificationResponse,
  siren: string,
): OpSearchHit[] {
  if (
    verification.status === 'not_found' ||
    verification.type === 'private' ||
    verification.status === 'private_entity'
  ) {
    return [];
  }
  const nom = verification.opName.trim();
  const verifiedSiren = Tools.normalizeSiren(verification.siren || siren);
  if (!verifiedSiren || !nom) {
    throw new Error('Réponse inattendue de GET /organismes-publics/verify');
  }
  return [{ siren: verifiedSiren, nom }];
}
