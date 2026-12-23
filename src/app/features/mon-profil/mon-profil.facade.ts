import { inject, Injectable, signal } from '@angular/core';
import { DUMMY_USERS } from '@domains/team-management/team-management.utils';
import { ContactUtils } from '@shared/tools/contact.utils';
import { MonProfilStore } from './mon-profil.store';

@Injectable()
export class MonProfilFacade {
  private readonly _store = inject(MonProfilStore);

  public readonly profile = this._store.profile;
  public readonly initials = this._store.initials;
  public readonly collectivite = this._store.collectivite;
  public readonly isAdmin = this._store.isAdmin;
  public readonly permissionRows = this._store.permissionRows;
  public readonly dummyUsers = signal(DUMMY_USERS).asReadonly();
  public readonly supportFormUrl = ContactUtils.supportFormUrl;
}
