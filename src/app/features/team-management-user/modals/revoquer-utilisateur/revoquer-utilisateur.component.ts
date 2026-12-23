import { NgPlural, NgPluralCase } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AccordeonComponent } from '@shared/components/accordeon/accordeon.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

import { TeamManagementUserFacade } from '@features/team-management-user/team-management-user.facade';

@Component({
  selector: 'ipper-revoquer-utilisateur',
  imports: [IconComponent, AccordeonComponent, ButtonDirective, NgPlural, NgPluralCase],
  templateUrl: './revoquer-utilisateur.component.html',
  styleUrl: './revoquer-utilisateur.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RevoquerUtilisateurComponent {
  private readonly _facade = inject(TeamManagementUserFacade);

  protected readonly selectedUser = this._facade.selectedUser;
  protected readonly selectedCollectivite = this._facade.selectedCollectivite;
  protected readonly hasChildren = this._facade.hasChildren;
  protected readonly collectiviteEnfants = this._facade.collectiviteEnfants;
  protected readonly accordeonOpened = signal(false);

  protected close(): void {
    this._facade.closeRevoquerUtilisateurModal();
  }

  protected revoqueUser(): void {
    this._facade.confirmRevocation();
  }
}
