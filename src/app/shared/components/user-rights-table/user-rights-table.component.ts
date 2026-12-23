import {
  ChangeDetectionStrategy,
  Component,
  input,
  signal,
  booleanAttribute,
} from '@angular/core';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

import { TeamPermissionRow } from '@shared/models/user-details.model';

@Component({
  selector: 'ipper-user-rights-table',
  imports: [IconComponent, ButtonLinkComponent],
  templateUrl: './user-rights-table.component.html',
  styleUrl: './user-rights-table.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserRightsTableComponent {
  readonly permissionRows = input.required<TeamPermissionRow[]>();
  readonly canToggleTable = input(false, { transform: booleanAttribute });
  readonly subjectLabel = input('du membre');

  isTableVisible = signal(false);

  protected toggleTable(): void {
    this.isTableVisible.set(!this.isTableVisible());
  }
}
