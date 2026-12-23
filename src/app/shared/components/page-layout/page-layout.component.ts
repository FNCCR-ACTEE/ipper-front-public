import { Component, computed, inject } from '@angular/core';
import { IpperSidebarComponent } from '@features/sidebar/ui/sidebar.component';
import { SidebarStore } from '@features/sidebar/sidebar.store';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { OpSelectorComponent } from '@features/op-selector/ui/op-selector.component';
import { FooterComponent } from '@shared/components/footer/footer.component';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';

interface FooterData {
  minimized: boolean;
  sticky: boolean;
}

@Component({
  selector: 'ipper-page-layout',
  imports: [OpSelectorComponent, IpperSidebarComponent, RouterOutlet, FooterComponent],
  templateUrl: './page-layout.component.html',
  styleUrl: './page-layout.component.less',
})
export class PageLayoutComponent {
  private readonly _sidebarStore = inject(SidebarStore);
  private readonly _router = inject(Router);
  private readonly _route = inject(ActivatedRoute);

  protected readonly sidebarMinimized = this._sidebarStore.minimized;

  private readonly _routeData = toSignal(
    this._router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this._getChildRouteData()),
    ),
  );

  protected readonly footerMinimized = computed(
    () => (this._routeData()?.['footer'] as FooterData | undefined)?.minimized ?? true,
  );
  protected readonly footerSticky = computed(
    () => (this._routeData()?.['footer'] as FooterData | undefined)?.sticky ?? true,
  );

  private _getChildRouteData(): Record<string, unknown> {
    let route = this._route;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.snapshot.data;
  }
}
