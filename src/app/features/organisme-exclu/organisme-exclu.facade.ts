import { inject, Injectable } from '@angular/core';
import { OrganismeExcluStore } from './organisme-exclu.store';

@Injectable()
export class OrganismeExcluFacade {
  private readonly _store = inject(OrganismeExcluStore);

  public readonly organisme = this._store.organisme;
}
