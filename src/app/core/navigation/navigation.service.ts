import { Location } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, Params, Router, UrlTree } from '@angular/router';
import { defaultPage } from '@core/navigation/default-page';
import { User } from '@domains/authentication/authentication.models';
import { filter } from 'rxjs';
import { OpStore } from '../../domains/op/op.store';

export enum IpperRoutes {
  SITE_CREATION = 'creation-site',
  PDL_CREATION = 'creation-pdl',
  VEHICULES = 'vehicules',
  SITES = 'sites',
  DASHBOARD = 'accueil',
  PDL = 'pdl',
  ECLAIRAGE_PUBLIC = 'eclairage-public',
  CONSENTEMENTS = 'consentements',
  GESTION_EQUIPE = 'gestion-equipe',
  CARTE = 'carte',
  WELCOME_TUTORIAL = 'bienvenue',
  MON_ESPACE = 'mon-espace',
}

@Injectable({
  providedIn: 'root',
})
export class NavigationService {
  private _router = inject(Router);
  private _location = inject(Location);
  private _opStore = inject(OpStore);
  private _selectedOpId = this._opStore.selectedOpId;
  private _urlHistory: string[] = [];
  public currentUrl = signal(this._router.url);
  public activatedRoute = computed<IpperRoutes | null>(() => {
    const url = this.currentUrl();
    return Object.values(IpperRoutes).find((route) => url.includes(route)) ?? null;
  });

  constructor() {
    this._router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this._urlHistory.push(event.urlAfterRedirects);
        this.currentUrl.set(event.urlAfterRedirects);
      });
  }

  goTo(route: IpperRoutes | string): void {
    const isKnownRoute = Object.values(IpperRoutes).includes(route as IpperRoutes);
    if (isKnownRoute) {
      this._router.navigate(['app', this._selectedOpId(), route]);
    } else {
      this._router.navigate([route]);
    }
  }

  navigate(route: string[], queryParams?: Params): void {
    if (queryParams) {
      this._router.navigate(['app', this._selectedOpId(), ...route], { queryParams });
    } else {
      this._router.navigate(['app', this._selectedOpId(), ...route]);
    }
  }

  navigateAdmin(route: string[]): void {
    this._router.navigate(['/admin', ...route]);
  }

  openInNewTab(route: string[]): void {
    const url = this._router.serializeUrl(
      this._router.createUrlTree(['app', this._selectedOpId(), ...route]),
    );
    window.open(url, '_blank');
  }

  // TODO: matching par sous-chaîne, donc un chemin préfixe renvoie vrai sur ses sous-routes.
  // Ex. isRouteActive(SITES_TABLEAU_ROUTE) (['sites']) serait vrai à la fois sur /sites ET /sites/carte.
  // C'est pourquoi l'onglet Tableau utilise !isMapActive() plutôt qu'un test direct. À durcir lors d'un refacto
  // (ex. Router.isActive avec paths: 'exact').
  isRouteActive(route: string | string[]): boolean {
    const segment = Array.isArray(route) ? route.join('/') : route;
    return this.currentUrl().includes(segment);
  }

  navigateAfterLogin(user: User): void {
    if (!user.isPending && user.isActive) {
      const redirectUrl = sessionStorage.getItem('redirectUrl');
      sessionStorage.removeItem('redirectUrl');
      this._router.navigateByUrl(redirectUrl ?? '/app');
    } else {
      this._router.navigate(['premiere-connexion']);
    }
  }

  navigateBackTo(target: UrlTree): void {
    if (this._urlHistory.at(-2) === this._router.serializeUrl(target)) {
      this._location.back();
    } else {
      this._router.navigateByUrl(target);
    }
  }

  goToPreviousMainPage(): void {
    const homeUrl = ['app', this._selectedOpId(), defaultPage];
    const hasAngularHistory = window.history.state?.navigationId > 1;

    if (hasAngularHistory) {
      const previousUrl = this._urlHistory[this._urlHistory.length - 2];
      if (previousUrl?.includes('creation')) {
        this._router.navigate(homeUrl);
      } else {
        this._location.back();
      }
    } else {
      this._router.navigate(homeUrl);
    }
  }
}
