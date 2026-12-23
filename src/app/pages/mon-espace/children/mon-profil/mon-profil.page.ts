import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MonProfilFacade } from '@features/mon-profil/mon-profil.facade';
import { MonProfilStore } from '@features/mon-profil/mon-profil.store';
import { MonProfilComponent } from '@features/mon-profil/ui/mon-profil/mon-profil.component';
import { TeamManagementListFacade } from '@features/team-management-list/team-management-list.facade';
import { TeamManagementListStore } from '@features/team-management-list/team-management-list.store';

@Component({
  selector: 'ipper-mon-profil-page',
  imports: [MonProfilComponent],
  templateUrl: './mon-profil.page.html',
  styleUrl: './mon-profil.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    MonProfilStore,
    MonProfilFacade,
    TeamManagementListStore,
    TeamManagementListFacade,
  ],
})
export class MonProfilPage {}
