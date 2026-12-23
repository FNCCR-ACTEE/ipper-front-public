import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  output,
} from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import {
  UserCollectiviteView,
  UserDetailView,
  UserRoleOption,
} from '@shared/models/user-details.model';
import { UserRole } from '@domains/authentication/authentication.models';
import { TeamPermissionRow } from '@domains/team-management/team-permission.model';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { NgPlural, NgPluralCase } from '@angular/common';
import { UserRightsTableComponent } from '../user-rights-table/user-rights-table.component';

@Component({
  selector: 'ipper-user-roles-and-rights',
  imports: [
    IconComponent,
    BadgeComponent,
    SelectInputComponent,
    UserRightsTableComponent,
    ButtonDirective,
    TooltipDirective,
    SirenPipe,
    NgPlural,
    NgPluralCase,
  ],
  templateUrl: './user-roles-and-rights.component.html',
  styleUrl: './user-roles-and-rights.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.user-roles-and-rights--split]': 'splitLayout()' },
})
export class UserRolesAndRightsComponent {
  userData = input.required<UserDetailView>();
  collectivite = input.required<UserCollectiviteView>();
  permissionRows = input.required<TeamPermissionRow[]>();
  readonly canToggleTable = input(false, { transform: booleanAttribute });
  readonly isRoleEditMode = input(false, { transform: booleanAttribute });
  readonly canDeleteUserRole = input(false, { transform: booleanAttribute });
  readonly roleOptions = input<UserRoleOption[]>([]);
  readonly subjectLabel = input('du membre');
  readonly splitLayout = input(false, { transform: booleanAttribute });
  readonly selectedRole = model<UserRole | null>(null);
  readonly deleteUserRole = output<UserRole>();

  protected readonly selectedRoleOption = computed(
    () =>
      this.roleOptions().find((option) => option.value === this.selectedRole()) ?? null,
  );

  protected hasCollectivitesEnfantsRattachees = computed(() => {
    const enfants = this.collectivite().collectivitesEnfant || [];
    return enfants.length !== 0;
  });

  protected roleBadgeColor(collectivite: UserCollectiviteView): string {
    return collectivite.isAdminRole
      ? 'var(--other-other-alpha-60-coral-alpha-60, rgba(234, 131, 64, 0.60))'
      : 'var(--other-other-alpha-60-lavender-alpha-60, rgba(163, 162, 196, 0.60))';
  }

  protected roleIconName(collectivite: UserCollectiviteView): 'admin' | 'user' {
    return collectivite.isAdminRole ? 'admin' : 'user';
  }

  protected onRoleChange(role: string | number | null | undefined): void {
    const userRole = role as UserRole;
    if (role !== null) {
      this.selectedRole.set(userRole);
    }
  }

  protected onDeleteUserRole(role: UserRole | null) {
    if (this.canDeleteUserRole() && role) this.deleteUserRole.emit(role);
  }
}
