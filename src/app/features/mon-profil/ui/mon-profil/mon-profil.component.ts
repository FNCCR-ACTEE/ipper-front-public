import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TeamManagementCardComponent } from '@features/team-management-list/ui/team-management-card/team-management-card.component';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { UserGeneralInfoComponent } from '@shared/components/user-general-info/user-general-info.component';
import { UserRolesAndRightsComponent } from '@shared/components/user-roles-and-rights/user-roles-and-rights.component';
import { MonProfilFacade } from '../../mon-profil.facade';

@Component({
  selector: 'ipper-mon-profil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DetailsCardComponent,
    IconComponent,
    InfoboxComponent,
    TeamManagementCardComponent,
    UserGeneralInfoComponent,
    UserRolesAndRightsComponent,
  ],
  templateUrl: './mon-profil.component.html',
  styleUrl: './mon-profil.component.less',
})
export class MonProfilComponent {
  private readonly _facade = inject(MonProfilFacade);

  protected readonly profile = this._facade.profile;
  protected readonly initials = this._facade.initials;
  protected readonly collectivite = this._facade.collectivite;
  protected readonly isAdmin = this._facade.isAdmin;
  protected readonly permissionRows = this._facade.permissionRows;
  protected readonly dummyUsers = this._facade.dummyUsers;
  protected readonly supportFormUrl = this._facade.supportFormUrl;
}
