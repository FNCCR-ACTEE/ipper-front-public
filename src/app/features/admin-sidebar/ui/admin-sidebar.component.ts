import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SidebarItemComponent } from '@shared/components/sidebar/sidebar-item/sidebar-item.component';
import { SidebarComponent } from '@shared/components/sidebar/sidebar.component';
import { ContextMenuDirective } from '@shared/directives/context-menu.directive';
import type { MenuAction } from '@shared/directives/context-menu.directive';
import { Component, inject } from '@angular/core';
import {
  AdminRoutes,
  AdminSidebarFacade,
} from '@features/admin-sidebar/admin-sidebar.facade';

@Component({
  selector: 'ipper-admin-sidebar',
  imports: [SidebarComponent, IconComponent, SidebarItemComponent, ContextMenuDirective],
  templateUrl: './admin-sidebar.component.html',
  styleUrl: './admin-sidebar.component.less',
})
export class AdminSidebarComponent {
  private readonly _facade = inject(AdminSidebarFacade);
  protected readonly minimized = this._facade.minimized;
  protected readonly userInitials = this._facade.userInitials;
  protected readonly user = this._facade.user;
  protected readonly activatedRoute = this._facade.activatedRoute;
  protected readonly demandesAjoutsPendingCount = this._facade.demandesAjoutsPendingCount;
  protected readonly mcpAvailable = this._facade.mcpAvailable;
  protected readonly showApiKeys = this._facade.showApiKeys;
  protected readonly verificationsAVerifierCount =
    this._facade.verificationsAVerifierCount;
  protected get routes() {
    return AdminRoutes;
  }
  protected profileActions: MenuAction[] = [
    {
      action: () => this._facade.openApiDocs(),
      label: 'Swagger API',
      icon: 'openinnew',
    },
    {
      action: () => this._facade.openPartnerApiDocs(),
      label: 'Swagger API partenaire',
      icon: 'openinnew',
    },
    {
      action: () => this._facade.backToApp(),
      label: 'Retourner vers IPPER',
      icon: 'arrow-left',
    },
    {
      action: () => this._facade.logout(),
      label: 'Se déconnecter',
      icon: 'logout',
    },
  ];

  protected goTo(route: AdminRoutes): void {
    this._facade.goTo(route);
  }

  protected toggleSidebar(): void {
    this._facade.toggleSidebar();
  }
}
