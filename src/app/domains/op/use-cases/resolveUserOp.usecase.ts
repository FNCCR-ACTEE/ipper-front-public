import { inject, Injectable } from '@angular/core';
import { User } from '@domains/authentication/authentication.models';
import { Tools } from '@shared/tools/tools';
import { OpApiService } from '../op.api';
import { OP, ResolvedUserOp, TypeOP } from '../op.models';

/**
 * Résout l'organisme d'un utilisateur à partir de son SIRET ProConnect.
 * Ne porte aucun état : chaque feature mappe le résultat dans son propre store.
 */
@Injectable({ providedIn: 'root' })
export class ResolveUserOpUseCase {
  private readonly _opApiService = inject(OpApiService);

  public async execute(user: User): Promise<ResolvedUserOp> {
    const siren = Tools.getSirenFromSiret(user.proconnectSiret);
    const response = await this._opApiService.verifyOrganization(siren);

    return {
      siren,
      op: await this._resolveOp(siren, response.status, response.opName),
      journeyType: response.status,
      source: response.source,
    };
  }

  private async _resolveOp(
    siren: string,
    status: ResolvedUserOp['journeyType'],
    opName: string,
  ): Promise<OP | null> {
    if (status === 'not_found') {
      return null;
    }
    if (status === 'known_op') {
      return this._opApiService.getOp(siren);
    }
    return {
      id: siren,
      nom: opName,
      typeOp: TypeOP.AUTRE,
      children: [],
    };
  }
}
