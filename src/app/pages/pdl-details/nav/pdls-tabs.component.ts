import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TabComponent } from '@shared/components/tabs/tab.component';
import { PERMISSION_MODULE } from '@domains/authentication/authentication.models';
import { CanReadDirective } from '@shared/directives/can-read.directive';

@Component({
  selector: 'ipper-pdls-tabs',
  imports: [TabComponent, IconComponent, CanReadDirective],
  templateUrl: './pdls-tabs.component.html',
  styleUrl: './pdls-tabs.component.less',
})
export class PdlsTabsComponent {
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);
  protected readonly permissionsModule = PERMISSION_MODULE;

  isRouteActive(path: string): boolean {
    const currentPath = this._router.url;
    return currentPath.includes(`/${path}`);
  }

  navigateTo(path: string): void {
    this._router.navigate([path], { relativeTo: this._route.parent });
  }
}
