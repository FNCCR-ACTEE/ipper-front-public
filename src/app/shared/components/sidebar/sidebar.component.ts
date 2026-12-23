import { Component, model, ViewEncapsulation } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SidebarItemComponent } from '@shared/components/sidebar/sidebar-item/sidebar-item.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

@Component({
  selector: 'actee-sidebar',
  imports: [IconComponent, SidebarItemComponent, TooltipDirective],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.less'],
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class.minimized]': 'this.minimized()',
    '[class]': '"actee-sidebar"',
  },
})
export class SidebarComponent {
  readonly minimized = model<boolean>(false);

  public toggle(): void {
    this.minimized.set(!this.minimized());
  }
}
