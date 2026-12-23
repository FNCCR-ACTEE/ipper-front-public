import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TeamManagementListFacade } from '../../team-management-list.facade';
import { TeamManagementCardComponent } from '../team-management-card/team-management-card.component';

@Component({
  selector: 'ipper-team-management-list',
  imports: [TeamManagementCardComponent],
  templateUrl: './team-management-list.component.html',
  styleUrl: './team-management-list.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamManagementListComponent {
  private readonly _facade = inject(TeamManagementListFacade);
  protected readonly filteredMembers = this._facade.filteredMembers;
}
