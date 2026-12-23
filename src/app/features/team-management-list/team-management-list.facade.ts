import { inject, Injectable } from '@angular/core';

import { User } from '@domains/authentication/authentication.models';
import { TeamManagementListStore } from './team-management-list.store';

@Injectable()
export class TeamManagementListFacade {
  private readonly _store = inject(TeamManagementListStore);
  readonly filteredMembers = this._store.filteredMembers;

  roleLabel = (member: User) => this._store.roleLabel(member);
  roleForSelectedOp = (member: User) => this._store.roleForSelectedOp(member);
  isAdmin = (member: User) => this._store.isAdmin(member);
  cardLinkLabel = (member: User) => this._store.cardLinkLabel(member);
  badgeColor = (member: User) => this._store.badgeColor(member);
  iconColor = (member: User) => this._store.iconColor(member);
  getIconName = (member: User) => this._store.getIconName(member);
}
