import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterOutlet } from '@angular/router';
import { NavigationService } from '@core/navigation/navigation.service';
import { AccesDistantsFacade } from '@features/acces-distants/acces-distants.facade';
import { AccesDistantsListComponent } from '@features/acces-distants/ui/acces-distants-list/acces-distants-list.component';
import { TeamManagementListFacade } from '@features/team-management-list/team-management-list.facade';
import { TeamManagementListStore } from '@features/team-management-list/team-management-list.store';
import { TeamManagementListComponent } from '@features/team-management-list/ui/team-management-list/team-management-list.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { TabComponent } from '@shared/components/tabs/tab.component';
import { TabsBarComponent } from '@shared/components/tabs/tabs-bar.component';

@Component({
  selector: 'ipper-team-management-page',
  templateUrl: './team-management.page.html',
  styleUrl: './team-management.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    TeamManagementListComponent,
    AccesDistantsListComponent,
    RouterOutlet,
    TabsBarComponent,
    TabComponent,
    IconComponent,
  ],
  providers: [TeamManagementListStore, TeamManagementListFacade],
})
export class TeamManagementPage {
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);
  private readonly _navigation = inject(NavigationService);
  private readonly _team = inject(TeamManagementListFacade);
  private readonly _accesDistants = inject(AccesDistantsFacade);

  protected readonly isRemote = computed(() =>
    this._navigation.currentUrl().includes('/acces-distants'),
  );
  protected readonly isAdmin = this._accesDistants.isAdmin;
  protected readonly memberCount = computed(() => this._team.filteredMembers().length);
  protected readonly activeKeyCount = this._accesDistants.activeCount;

  protected showUsers(): void {
    if (this.isRemote()) {
      void this._router.navigate(['./'], { relativeTo: this._route });
    }
  }

  protected showRemoteAccess(): void {
    if (!this.isRemote()) {
      void this._router.navigate(['acces-distants'], { relativeTo: this._route });
    }
  }
}
