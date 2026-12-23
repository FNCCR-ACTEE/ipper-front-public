import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';
import { HttpContext, httpResource } from '@angular/common/http';
import { Injectable, ResourceRef } from '@angular/core';
import { SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION } from '@core/interceptors/http-error-context.tokens';
import { ApiBaseService } from '@core/services/api-base.service';
import { Tools } from '@shared/tools/tools';
import {
  EMPTY_VERIFICATION_COUNTS,
  ImportHorsPlateformePayload,
  VerificationPerimetreCounts,
  VerificationPerimetreDetail,
  VerificationsPerimetreListParams,
  VerificationsPerimetreResponse,
} from './declarations-op-enfants.models';

const VERIFICATIONS_ENDPOINT = 'declarations-op-enfants/verifications';

@Injectable({ providedIn: 'root' })
export class AdminDeclarationsOpEnfantsApiService {
  private readonly _getApiUrl = ApiBaseService.buildApiUrl;

  /**
   * Import `multipart/form-data` : pas de `Content-Type` explicite, le
   * navigateur ajoute la boundary. Les 422 (fichier illisible, aucune
   * collectivité connue) portent un message métier affiché par la facade, la
   * notification générique de l'intercepteur est donc désactivée.
   */
  public importHorsPlateforme(payload: ImportHorsPlateformePayload): HttpMutationRequest {
    const formData = new FormData();
    formData.append('file', payload.file, payload.file.name);
    formData.append('opId', payload.opId);
    formData.append('expediteur', payload.expediteur);
    formData.append('commentaire', payload.commentaire);

    return {
      url: this._getApiUrl('admin/declarations-op-enfants/import-hors-plateforme'),
      method: 'POST',
      body: formData,
      context: new HttpContext().set(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION, true),
    };
  }

  public createVerificationsResource(
    params: () => VerificationsPerimetreListParams,
  ): ResourceRef<VerificationsPerimetreResponse | undefined> {
    return httpResource<VerificationsPerimetreResponse>(() => ({
      url: this._getApiUrl(VERIFICATIONS_ENDPOINT),
      params: Tools.buildHttpParams(params()),
    }));
  }

  public createVerificationDetailResource(
    declarationId: () => string | undefined,
  ): ResourceRef<VerificationPerimetreDetail | undefined> {
    return httpResource<VerificationPerimetreDetail>(() => {
      const id = declarationId();
      return id ? this._getApiUrl(`${VERIFICATIONS_ENDPOINT}/${id}`) : undefined;
    });
  }

  /** `counts` couvre toute la file quelle que soit la page : la plus petite suffit. */
  public createVerificationsCountsResource(): ResourceRef<VerificationPerimetreCounts> {
    return httpResource<VerificationPerimetreCounts>(
      () => ({
        url: this._getApiUrl(VERIFICATIONS_ENDPOINT),
        params: { page: 1, pageSize: 1 },
      }),
      {
        parse: (response: unknown) =>
          (response as VerificationsPerimetreResponse).counts ??
          EMPTY_VERIFICATION_COUNTS,
        defaultValue: EMPTY_VERIFICATION_COUNTS,
      },
    );
  }

  public verifierDeclaration(declarationId: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`${VERIFICATIONS_ENDPOINT}/${declarationId}/verifier`),
      method: 'POST',
    };
  }
}
