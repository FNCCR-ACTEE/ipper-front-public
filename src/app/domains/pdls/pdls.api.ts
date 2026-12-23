import { firstValueFrom, map } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable, resource } from '@angular/core';
import { HttpMutationRequest } from '@angular-architects/ngrx-toolkit';

import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import { buildExportFileName, downloadBlob } from '@shared/tools/export.utils';
import { parseContentDispositionFilename } from '@shared/tools/http.utils';
import {
  FacteursConversionEnergieResponse,
  PdlExportFilters,
  PdlPayload,
  PointDeLivraison,
  PdlResponse,
} from '@domains/pdls/models/pdls.model';

import {
  ArmoireEclairageCreatePayload,
  ArmoireEclairageUpdate,
} from './models/armoire-eclairage.model';
import { EnergieCategory, TypeEnergie } from './models/pdl-type-energie.model';
import { PdlVerificationResult } from './models/pdl-verification.model';
import { getPdlWithRoundedDistribution } from './pdls.utils';

@Injectable({
  providedIn: 'root',
})
export class PdlsApiService {
  private _httpClient = inject(HttpClient);
  private _opStore = inject(OpStore);
  private _selectedOpId = this._opStore.selectedOpId;
  private _getApiUrl = ApiBaseService.buildApiUrl;

  public pdlListResource = resource({
    params: () => this._selectedOpId() ?? undefined,
    loader: () => this.getPdls(),
    defaultValue: [],
  });

  private get _opId(): string {
    const opId = this._selectedOpId();
    if (opId !== null) {
      return opId;
    }
    throw new Error(`No OP selected!`);
  }

  public async getPdls(): Promise<PointDeLivraison[]> {
    return firstValueFrom(
      this._httpClient
        .get<PdlResponse>(this._getApiUrl('pdls'), {
          params: { opId: this._opId },
        })
        .pipe(map((response) => getPdlWithRoundedDistribution(response.items))),
    );
  }

  public async downloadPdlsExport(filters: PdlExportFilters): Promise<void> {
    const response = await firstValueFrom(
      this._httpClient.get(this._getApiUrl('pdls/export'), {
        params: {
          opId: this._opId,
          typeEnergie: filters.typeEnergie,
          typeRattachement: filters.typeRattachement,
          ...(filters.search && { search: filters.search }),
        },
        responseType: 'blob',
        observe: 'response',
      }),
    );
    downloadBlob(
      response.body!,
      parseContentDispositionFilename(response.headers.get('Content-Disposition')) ??
        buildExportFileName('IPPER_PDL', 'xlsx'),
    );
  }

  public createPdl(payload: PdlPayload): HttpMutationRequest {
    return {
      url: this._getApiUrl('pdls'),
      method: 'POST',
      body: payload,
    };
  }

  public updatePdl(pdlId: string, payload: PdlPayload): HttpMutationRequest {
    return {
      url: this._getApiUrl(`pdls/${pdlId}`),
      method: 'PATCH',
      body: payload,
    };
  }

  public createArmoire(payload: ArmoireEclairageCreatePayload): HttpMutationRequest {
    return {
      url: this._getApiUrl('armoires'),
      method: 'POST',
      body: payload,
    };
  }

  public updateArmoire({
    armoireId,
    payload,
  }: ArmoireEclairageUpdate): HttpMutationRequest {
    return {
      url: this._getApiUrl(`armoires/${armoireId}`),
      method: 'PATCH',
      body: payload,
    };
  }

  public deletePdl(pdlId: string): HttpMutationRequest {
    return {
      url: this._getApiUrl(`pdls/${pdlId}`),
      method: 'DELETE',
    };
  }

  public readonly conversionFactorsResource = resource({
    loader: () => this.getConversionFactors(),
  });

  private getConversionFactors(): Promise<FacteursConversionEnergieResponse> {
    return firstValueFrom(
      this._httpClient.get<FacteursConversionEnergieResponse>(
        this._getApiUrl('pdls/facteurs-conversion-energie'),
      ),
    );
  }

  public typeEnergieResources = resource({
    loader: () => this.getTypeEnergies(),
    defaultValue: [],
  });

  public getTypeEnergies(): Promise<TypeEnergie[]> {
    return firstValueFrom(
      this._httpClient.get<TypeEnergie[]>('data/referential/typeEnergie.json'),
    );
  }

  public async verifyPdlIdentifier(
    value: string,
    energy: EnergieCategory,
  ): Promise<PdlVerificationResult> {
    return firstValueFrom(
      this._httpClient.get<PdlVerificationResult>(
        this._getApiUrl('pdls/verify-distributor'),
        {
          params: {
            opId: this._opId,
            pdlIdentifier: value,
            typeEnergie: energy,
          },
        },
      ),
    );
  }
}
