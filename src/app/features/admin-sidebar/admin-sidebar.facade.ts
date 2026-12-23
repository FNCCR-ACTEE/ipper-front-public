import { computed, inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { USER_ROLE } from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { ServerConfigApiService } from '@domains/authentication/server-config.api';
import { LogoutUseCase } from '@domains/authentication/use-cases/logout.usecase';
import { PopoverService } from '@shared/components/popover/popover.service';
import { isRecord } from '@shared/tools/record.utils';
import { AdminSidebarStore } from '@features/admin-sidebar/admin-sidebar.store';
import { SwaggerAccessService } from '@core/services/swagger-access.service';
import { filter } from 'rxjs';

export enum AdminRoutes {
  UTILISATEURS = 'utilisateurs',
  DEMANDES_AJOUTS = 'demandes-ajouts',
  CLES_API = 'cles-api',
  AUDITS = 'audits',
  TACHES = 'taches',
  FEATURE_FLAGS = 'feature-flags',
  ASSISTANTS_IA = 'assistants-ia',
  DECLARATIONS_PERIMETRE = 'declarations-perimetre',
}

@Injectable({
  providedIn: 'root',
})
export class AdminSidebarFacade {
  private readonly _adminSidebarStore = inject(AdminSidebarStore);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _logoutUseCase = inject(LogoutUseCase);
  private readonly _popoverService = inject(PopoverService);
  private readonly _router = inject(Router);
  private readonly _swaggerAccess = inject(SwaggerAccessService);
  private readonly _configService = inject(ServerConfigApiService);

  private _currentUrl = signal(this._router.url);

  public readonly minimized = this._adminSidebarStore.minimized;
  public readonly userInitials = this._authStore.connectedUserInitials;
  public readonly user = this._authStore.connectedUser;
  public readonly demandesAjoutsPendingCount =
    this._adminSidebarStore.demandesPendingTotal;
  // Shown only where the OAuth connection of the assistants is enabled
  public readonly mcpAvailable = computed(() => !!this._configService.mcpUrl());
  public readonly showApiKeys = computed(() =>
    hasIpperAdminRole(this._authStore.connectedUser()?.roles),
  );
  public readonly verificationsAVerifierCount =
    this._adminSidebarStore.verificationsAVerifierTotal;
  public activatedRoute = computed<AdminRoutes | null>(() => {
    const url = this._currentUrl();
    return Object.values(AdminRoutes).find((route) => url.includes(route)) ?? null;
  });

  constructor() {
    this._router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this._currentUrl.set(event.urlAfterRedirects);
      });
  }

  public goTo(route: AdminRoutes): void {
    this._router.navigate(['/admin', route]);
  }

  public backToApp(): void {
    this._popoverService.close();
    this._router.navigate(['/']);
  }

  public logout(): void {
    this._popoverService.close();
    this._logoutUseCase.execute();
  }

  public openApiDocs(): void {
    this._popoverService.close();
    void this._swaggerAccess.openApiDocs();
  }

  public openPartnerApiDocs(): void {
    this._popoverService.close();
    this._swaggerAccess.openPartnerApiDocs();
  }

  public toggleSidebar(): void {
    this._adminSidebarStore.toggle();
  }
}

function hasIpperAdminRole(roles: unknown): boolean {
  const entries = Array.isArray(roles)
    ? roles
    : isRecord(roles)
      ? Object.values(roles)
      : [];
  return entries.some((role) => isRecord(role) && role['role'] === USER_ROLE.IPPER_ADMIN);
}
