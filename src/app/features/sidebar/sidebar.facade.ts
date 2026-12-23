import { computed, inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { OpStore } from '@domains/op/op.store';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { LogoutUseCase } from '@domains/authentication/use-cases/logout.usecase';
import { PopoverService } from '@shared/components/popover/popover.service';
import { SidebarStore } from '@features/sidebar/sidebar.store';
import { OpSelectorStore } from '@features/op-selector/op-selector.store';
import { MonEspaceTab } from '@features/mon-espace/mon-espace.model';

@Injectable({
  providedIn: 'root',
})
export class SidebarFacade {
  private readonly _sidebarStore = inject(SidebarStore);
  private readonly _opStore = inject(OpStore);
  private readonly _opSelectorStore = inject(OpSelectorStore);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _logoutUseCase = inject(LogoutUseCase);
  private readonly _popoverService = inject(PopoverService);
  private readonly _navigation = inject(NavigationService);
  private readonly _router = inject(Router);

  public readonly minimized = this._sidebarStore.minimized;
  public readonly selectedOpColor = this._sidebarStore.selectedOpColor;
  public readonly selectedOpAcronym = this._opStore.selectedOpAcronym;
  public readonly selectedOp = this._opStore.selectedOpData;
  public readonly userInitials = this._authStore.connectedUserInitials;
  public readonly user = this._authStore.connectedUser;
  public readonly userRoleLabel = this._sidebarStore.connectedUserRoleLabel;
  public readonly activatedRoute = this._navigation.activatedRoute;
  public readonly isMonEspaceActive = computed(
    () => this._navigation.activatedRoute() === IpperRoutes.MON_ESPACE,
  );
  public readonly canAccessAdmin = computed(() =>
    this._authStore.hasPermissions(
      PERMISSION_MODULE.ADMINISTRATION,
      PERMISSION_ACTION.READ,
      this._opStore.selectedOpId(),
    ),
  );

  public goTo(route: IpperRoutes | string): void {
    this._navigation.goTo(route);
  }

  public openMonEspace(tab: MonEspaceTab): void {
    this._popoverService.close();
    this._navigation.navigate([IpperRoutes.MON_ESPACE, tab]);
  }

  public openAdmin(): void {
    this._popoverService.close();
    this._navigation.goTo('admin');
  }

  public logout(): void {
    this._popoverService.close();
    this._logoutUseCase.execute();
  }

  public toggleSidebar(): void {
    this._sidebarStore.toggle();
  }

  public openOpSelector(): void {
    this._opSelectorStore.open();
  }
}
