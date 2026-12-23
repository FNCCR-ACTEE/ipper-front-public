import { inject, Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { Events } from '@ngrx/signals/events';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { User } from '@domains/authentication/authentication.models';
import { OpStore } from '@domains/op/op.store';
import { analyticsEvents, AnalyticsEventPayload } from '@core/analytics/analytics.events';
import { CLARITY_DATALAYER_EVENT } from '@core/analytics/analytics.event-names';

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly _router = inject(Router);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _opStore = inject(OpStore);
  private readonly _events = inject(Events);

  private _lastUserContext = '';

  constructor() {
    this._router.events
      .pipe(
        takeUntilDestroyed(),
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      )
      .subscribe(() => {
        this.trackPageView();
        this.trackUserContext();
      });

    this._events
      .on(analyticsEvents.track)
      .pipe(takeUntilDestroyed())
      .subscribe(({ payload }) => this.trackEvent(payload));
  }

  private trackEvent(payload: AnalyticsEventPayload): void {
    this.push(CLARITY_DATALAYER_EVENT, { clarityEvent: payload.event });
  }

  private trackPageView(): void {
    const pageType = this.buildPageType();
    this.push('virtual_page', {
      page_type: pageType,
      module: this.getModule(pageType),
      user_id: this._authStore.connectedUserId(),
    });
  }

  private trackUserContext(): void {
    const user = this._authStore.connectedUser();
    if (!user) {
      return;
    }

    const opSiren = this._opStore.selectedOpId();

    const isFnccrUser = user.email.toLowerCase().endsWith('fnccr.asso.fr');

    const context = {
      user_type: isFnccrUser ? 'internal' : 'external',
      user_role: this.getUserRoleForOp(user, opSiren),
      op_type: this._opStore.selectedOpData()?.typeOp ?? null,
      is_multi_op: this._opStore.opListEntities().length > 1,
    };

    const serialized = JSON.stringify(context);
    if (serialized === this._lastUserContext) {
      return;
    }

    this._lastUserContext = serialized;
    this.push('user_context', context);
  }

  /**
   * Rebuilds the route definition with params kept as `:name`
   * (e.g. `app/:id/sites/:siteId/identite`) so Clarity groups pages by template
   * instead of by raw URL.
   */
  private buildPageType(): string {
    const parts: string[] = [];
    let route: ActivatedRouteSnapshot | null = this._router.routerState.snapshot.root;
    while (route) {
      const path = route.routeConfig?.path;
      if (path) {
        parts.push(path);
      }
      route = route.firstChild;
    }
    return parts.join('/') || '/';
  }

  private getModule(pageType: string): string {
    if (pageType.includes('site')) {
      return 'sitesBatiments';
    }
    if (pageType.includes('pdl')) {
      return 'energiesPdl';
    }
    if (pageType.includes('vehicule')) {
      return 'flotteVehicules';
    }
    if (pageType.includes('eclairage')) {
      return 'eclairagePublic';
    }
    if (pageType.includes('gestion-equipe')) {
      return 'gestionEquipe';
    }
    if (pageType.includes('consentement')) {
      return 'gestionMandats';
    }
    if (pageType.includes('admin')) {
      return 'administration';
    }
    return 'autre';
  }

  private getUserRoleForOp(user: User, opSiren: string | null): string | null {
    const rolesByOp = (user.roles ?? {}) as unknown as Record<string, { role?: string }>;
    const opRoles =
      (opSiren ? rolesByOp[opSiren] : undefined) ?? Object.values(rolesByOp)[0];
    return opRoles?.role ?? null;
  }

  private push(event: string, params: Record<string, unknown> = {}): void {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...params });
  }
}
