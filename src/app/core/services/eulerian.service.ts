import { inject, Injectable } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter, skip } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

declare global {
  interface Window {
    EA_push?: (...args: unknown[]) => void;
  }
}

/**
 * Sends Eulerian page view hits on each Angular SPA navigation.
 *
 * The Eulerian collector script is loaded by the GTM container and exposes
 * `window.EA_push`. Calling it with no arguments triggers a page view using
 * the current `document.location` — which Angular updates before the
 * `NavigationEnd` event fires, so no manual URL override is needed.
 */
@Injectable({
  providedIn: 'root',
})
export class EulerianService {
  private _router = inject(Router);

  constructor() {
    this._router.events
      .pipe(
        takeUntilDestroyed(),
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        // Skip the first NavigationEnd — GTM already sends the initial page view on container load
        skip(1),
      )
      .subscribe(() => {
        window.EA_push?.();
      });
  }
}
