import { inject, Injectable } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import {
  ChoixReconfigurationSite,
  ChoixReconfigurationSiteComponent,
} from '@shared/modals/choix-reconfiguration-site/choix-reconfiguration-site.component';
import { SiteDetailsNavigationStore } from '@features/site-details-navigation/site-details-navigation.store';
import { injectModal } from '@shared/components/modal/modal.service';

@Injectable()
export class SiteDetailsNavigationFacade {
  private readonly _siteDetailsNavigationStore = inject(SiteDetailsNavigationStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _modal = injectModal();

  public readonly selectedSite = this._siteDetailsNavigationStore.selectedSite;
  public readonly batiments = this._siteDetailsNavigationStore.batiments;
  public readonly batimentShapes = this._siteDetailsNavigationStore.batimentShapes;
  public readonly siteShapes = this._siteDetailsNavigationStore.siteShapes;
  public readonly selectedBatimentId =
    this._siteDetailsNavigationStore.selectedBatimentId;
  public readonly batimentListId = this._siteDetailsNavigationStore.batimentListId;
  public readonly isSiteShown = this._siteDetailsNavigationStore.isSiteShown;
  public readonly rnbList = this._siteDetailsNavigationStore.rnbList;
  public readonly show3DMap = this._siteDetailsNavigationStore.show3DMap;
  public readonly hasRnbAssocies = this._siteDetailsNavigationStore.hasRnbAssocies;
  public readonly isRnbDataReady = this._siteDetailsNavigationStore.isRnbDataReady;

  public showSite(): void {
    const site = this.selectedSite();
    if (site) {
      this._navigation.navigate(['sites', site.id, 'identite']);
    }
  }

  public showBatiment(batId: string): void {
    const site = this.selectedSite();
    if (site) {
      this._navigation.navigate(['sites', site.id, 'batiment', batId]);
    }
  }

  public async openReconfigurationModal(): Promise<void> {
    const choice = await this._modal.open<ChoixReconfigurationSite>({
      component: ChoixReconfigurationSiteComponent,
      type: 'open',
      size: 'small',
      title: 'Reconfigurer mon site',
    });

    if (choice === 'batiments') {
      this.goToConfigurerBatiments();
    } else if (choice === 'parcelles') {
      this.goToConfigurerParcelles();
    }
  }

  public goToConfigurerParcelles(): void {
    const siteId = this.selectedSite()?.id;
    if (siteId) {
      this._navigation.navigate(['sites', siteId, 'configurer-parcelles']);
    }
  }

  public goToConfigurerBatiments(): void {
    const siteId = this.selectedSite()?.id;
    if (siteId) {
      this._navigation.navigate(['sites', siteId, 'configurer-batiments']);
    }
  }
}
