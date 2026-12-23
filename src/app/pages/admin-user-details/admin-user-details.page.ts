import { Component, effect, inject, input } from '@angular/core';

import { AdminUserDetailsStore } from '@features/admin-user-details/admin-user-details.store';
import { AdminUserDetailsComponent } from '@features/admin-user-details/ui/admin-user-details.component';
import { AdminUserDetailsFacade } from '@features/admin-user-details/admin-user-details.facade';
import { TeamManagementListFacade } from '@features/team-management-list/team-management-list.facade';
import { TeamManagementListStore } from '@features/team-management-list/team-management-list.store';

@Component({
  selector: 'ipper-admin-user-details-page',
  imports: [AdminUserDetailsComponent],
  providers: [
    AdminUserDetailsStore,
    AdminUserDetailsFacade,
    TeamManagementListStore,
    TeamManagementListFacade,
  ],
  templateUrl: './admin-user-details.page.html',
  styleUrl: './admin-user-details.page.less',
})
export class AdminUserDetailsPage {
  readonly userId = input.required<string>();

  private readonly _facade = inject(AdminUserDetailsFacade);

  constructor() {
    effect(() => {
      this._facade.setSelectedUserId(this.userId());
    });
  }
}
