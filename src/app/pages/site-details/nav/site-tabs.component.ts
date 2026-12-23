import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TabComponent } from '@shared/components/tabs/tab.component';
import { CanReadDirective } from '@shared/directives/can-read.directive';
import { PERMISSION_MODULE } from '@domains/authentication/authentication.models';

@Component({
  selector: 'ipper-site-tabs',
  imports: [TabComponent, IconComponent, CanReadDirective],
  templateUrl: './site-tabs.component.html',
  styleUrl: './site-tabs.component.less',
})
export class SiteTabsComponent {
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);
  protected readonly permissionsModule = PERMISSION_MODULE;

  isRouteActive(path: string): boolean {
    const currentPath = this._router.url;
    if (path === 'identite') {
      return currentPath.includes('/identite') || currentPath.includes('/batiment');
    }
    return currentPath.includes(`/${path}`);
  }

  navigateTo(path: string): void {
    const siteId = this._route.parent?.snapshot.paramMap.get('siteId');
    const opId = this._route.parent?.parent?.snapshot.paramMap.get('id');

    if (siteId && opId) {
      void this._router.navigate(['app', opId, 'sites', siteId, path]);
    }
  }
}
