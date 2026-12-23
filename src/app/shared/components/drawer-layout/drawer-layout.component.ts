import { DrawerTopBarComponent } from '@shared/components/drawers/drawer-top-bar/drawer-top-bar.component';
import { DrawerComponent } from '@shared/components/drawers/drawer/drawer.component';
import { TabsBarComponent } from '@shared/components/tabs/tabs-bar.component';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterOutlet } from '@angular/router';
import { NavigationService } from '@core/navigation/navigation.service';
import { SwaggerAccessService } from '@core/services/swagger-access.service';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';

@Component({
  selector: 'ipper-drawer-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DrawerComponent,
    RouterOutlet,
    DrawerTopBarComponent,
    TabsBarComponent,
    ButtonDirective,
    IconComponent,
  ],
  templateUrl: './drawer-layout.component.html',
  styleUrl: './drawer-layout.component.less',
})
export class DrawerLayoutComponent {
  private readonly _router = inject(Router);
  private readonly _activatedRoute = inject(ActivatedRoute);
  private readonly _navigation = inject(NavigationService);
  private readonly _swagger = inject(SwaggerAccessService);

  public drawerTitle = input.required<string>();
  public showApiDocs = input(false, { transform: booleanAttribute });
  public apiDocs = input<'internal' | 'partner'>('internal');
  public isDrawerOpened = signal<boolean>(true);

  public openApiDocs(): void {
    if (this.apiDocs() === 'partner') {
      this._swagger.openPartnerApiDocs();
      return;
    }
    void this._swagger.openApiDocs();
  }

  public close(): void {
    this.isDrawerOpened.set(false);
    setTimeout(() => {
      this._navigation.navigateBackTo(
        this._router.createUrlTree(['../'], { relativeTo: this._activatedRoute }),
      );
    }, 300);
  }
}
