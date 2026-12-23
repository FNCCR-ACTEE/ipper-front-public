import { computed, inject, Injectable, signal, Signal, untracked } from '@angular/core';
import { Tools } from '@shared/tools/tools';
import { OpApiService } from './op.api';
import { OP, TypeOP } from './op.models';

/**
 * Résout un SIREN, public ou privé, via GET /organismes-publics/verify/{siren}.
 */
@Injectable({ providedIn: 'root' })
export class SirenLookupService {
  private readonly _opApi = inject(OpApiService);
  private readonly _resolved = signal<ReadonlyMap<string, OP>>(new Map());
  private readonly _inFlight = new Map<string, Promise<OP>>();

  public resolve(siren: string): Promise<OP> {
    const key = Tools.normalizeSiren(siren);
    const cached = untracked(() => this._resolved().get(key));
    if (cached) {
      return Promise.resolve(cached);
    }

    let request = this._inFlight.get(key);
    if (!request) {
      request = this.fetchVerified(key);
      this._inFlight.set(key, request);
    }
    return request;
  }

  private async fetchVerified(key: string): Promise<OP> {
    try {
      const verification = await this._opApi.verifyOrganization(key);
      if (verification.status === 'not_found') {
        throw new Error(`SIREN ${key} introuvable`);
      }
      const op: OP = {
        id: verification.siren || key,
        nom: verification.opName,
        typeOp: TypeOP.AUTRE,
        children: [],
      };
      this._resolved.update((resolved) => new Map(resolved).set(key, op));
      return op;
    } finally {
      this._inFlight.delete(key);
    }
  }

  public getOrganisme(siren: () => string | null | undefined): Signal<OP | undefined> {
    return computed(() => this.resolved(siren()));
  }

  public resolved(siren: string | null | undefined): OP | undefined {
    const key = Tools.normalizeSiren(siren);
    return key ? this._resolved().get(key) : undefined;
  }

  public clear(): void {
    this._resolved.set(new Map());
  }
}
