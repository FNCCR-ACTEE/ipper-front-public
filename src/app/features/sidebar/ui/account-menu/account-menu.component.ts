import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MON_ESPACE_TABS } from '@features/mon-espace/mon-espace.model';
import { SidebarFacade } from '@features/sidebar/sidebar.facade';
import { DropoverItemComponent } from '@shared/components/dropovers/dropover-item/dropover-item.component';
import { DropoverComponent } from '@shared/components/dropovers/dropover/dropover.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { CommonPopoverComponent } from '@shared/components/popover/common-popover.component';

@Component({
  selector: 'ipper-account-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [A11yModule, DropoverComponent, DropoverItemComponent, IconComponent],
  templateUrl: './account-menu.component.html',
  styleUrl: './account-menu.component.less',
})
export class AccountMenuComponent extends CommonPopoverComponent {
  private readonly _facade = inject(SidebarFacade);

  protected readonly user = this._facade.user;
  protected readonly userInitials = this._facade.userInitials;
  protected readonly userRoleLabel = this._facade.userRoleLabel;
  protected readonly canAccessAdmin = this._facade.canAccessAdmin;

  protected openMonProfil(): void {
    this._facade.openMonEspace(MON_ESPACE_TABS.PROFIL);
  }

  protected openMonOrganisme(): void {
    this._facade.openMonEspace(MON_ESPACE_TABS.ORGANISME);
  }

  protected openAdmin(): void {
    this._facade.openAdmin();
  }

  protected logout(): void {
    this._facade.logout();
  }
}
