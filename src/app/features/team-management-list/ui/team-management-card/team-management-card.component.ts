import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  booleanAttribute,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { User } from '@domains/authentication/authentication.models';
import { TeamManagementListFacade } from '@features/team-management-list/team-management-list.facade';

@Component({
  selector: 'ipper-team-management-card',
  imports: [IconComponent, BadgeComponent, RouterLink],
  templateUrl: './team-management-card.component.html',
  styleUrl: './team-management-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamManagementCardComponent {
  member = input.required<User>();
  isDummyUser = input(false, { transform: booleanAttribute });

  private readonly _teamManagementListFacade = inject(TeamManagementListFacade);

  protected readonly isAdmin = computed(() =>
    this._teamManagementListFacade.isAdmin(this.member()),
  );

  protected readonly roleLabel = computed(() =>
    this._teamManagementListFacade.roleLabel(this.member()),
  );

  protected readonly cardLinkLabel = computed(() =>
    this._teamManagementListFacade.cardLinkLabel(this.member()),
  );

  protected readonly badgeColor = computed(() =>
    this._teamManagementListFacade.badgeColor(this.member()),
  );

  protected readonly iconColor = computed(() =>
    this._teamManagementListFacade.iconColor(this.member()),
  );

  protected readonly getIconName = computed(() =>
    this._teamManagementListFacade.getIconName(this.member()),
  );
}
