import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SidebarItemComponent } from '@shared/components/sidebar/sidebar-item/sidebar-item.component';
import { SidebarComponent } from '@shared/components/sidebar/sidebar.component';
import { PopoverDirective } from '@shared/components/popover/popover.directive';
import { Component, inject } from '@angular/core';
import { PERMISSION_MODULE } from '@domains/authentication/authentication.models';
import { IpperRoutes } from '@core/navigation/navigation.service';
import { AskQuestionCardComponent } from '@features/contact/ui/ask-question-card/ask-question-card.component';
import { SidebarFacade } from '@features/sidebar/sidebar.facade';
import { CanReadDirective } from '@shared/directives/can-read.directive';
import { TrackEventDirective } from '@core/analytics/track-event.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { AccountMenuComponent } from './account-menu/account-menu.component';

@Component({
  selector: 'ipper-sidebar',
  imports: [
    SidebarComponent,
    IconComponent,
    SidebarItemComponent,
    PopoverDirective,
    AskQuestionCardComponent,
    CanReadDirective,
    TrackEventDirective,
    TooltipDirective,
  ],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.less',
})
export class IpperSidebarComponent {
  private readonly _facade = inject(SidebarFacade);
  protected readonly minimized = this._facade.minimized;
  protected readonly selectedOpAcronym = this._facade.selectedOpAcronym;
  protected readonly selectedOp = this._facade.selectedOp;
  protected readonly selectedOpColor = this._facade.selectedOpColor;
  protected readonly userInitials = this._facade.userInitials;
  protected readonly user = this._facade.user;
  protected readonly activatedRoute = this._facade.activatedRoute;
  protected readonly isMonEspaceActive = this._facade.isMonEspaceActive;
  protected readonly routes = IpperRoutes;
  protected readonly permissionModules = PERMISSION_MODULE;
  protected readonly accountMenu = AccountMenuComponent;

  public goTo(route: IpperRoutes | string): void {
    this._facade.goTo(route);
  }

  public openDoc(): void {
    window.open('https://ipper.zendesk.com/hc/fr', '_blank');
  }

  public toggleSidebar(): void {
    this._facade.toggleSidebar();
  }

  public openOpSelector(): void {
    this._facade.openOpSelector();
  }
}
