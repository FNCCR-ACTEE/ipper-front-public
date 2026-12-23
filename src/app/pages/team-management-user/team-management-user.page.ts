import { Component, effect, inject, input } from '@angular/core';

import { TeamManagementUserComponent } from '@features/team-management-user/ui/team-management-user/team-management-user.component';
import { TeamManagementUserFacade } from '@features/team-management-user/team-management-user.facade';
import { TeamManagementUserStore } from '@features/team-management-user/team-management-user.store';

@Component({
  selector: 'ipper-team-management-user-page',
  imports: [TeamManagementUserComponent],
  providers: [TeamManagementUserStore, TeamManagementUserFacade],
  templateUrl: './team-management-user.page.html',
  styleUrl: './team-management-user.page.less',
})
export class TeamManagementUserPage {
  readonly userId = input.required<string>();

  private readonly _facade = inject(TeamManagementUserFacade);

  constructor() {
    effect(() => {
      this._facade.setSelectedUserId(this.userId());
    });
  }
}
