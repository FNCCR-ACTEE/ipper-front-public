import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { Site } from '@domains/sites/sites.models';
import { LocaliserSiteFacade } from '../../localiser-site.facade';
import { LocaliserSiteFormComponent } from '../localiser-site-form/localiser-site-form.component';

@Component({
  selector: 'ipper-unlocated-site-list',
  imports: [ButtonComponent, IconComponent, LocaliserSiteFormComponent],
  templateUrl: './unlocated-site-list.component.html',
  styleUrl: './unlocated-site-list.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UnlocatedSiteListComponent {
  private readonly _facade = inject(LocaliserSiteFacade);
  private readonly _scrollTargetId = this._facade.initialSelectedSiteId;

  protected readonly nonLocatedSiteList = this._facade.nonLocatedSiteList;
  protected readonly expandedSiteId = this._facade.expandedSiteId;
  protected readonly selectedSiteId = this._facade.selectedSiteId;
  protected readonly nonLocatedSiteLength = this._facade.nonLocatedSiteLength;

  constructor() {
    afterRenderEffect(() => {
      const targetId = this._scrollTargetId();
      if (!targetId) {
        return;
      }
      const isInList = this.nonLocatedSiteList().some((site) => site.id === targetId);
      if (!isInList) {
        return;
      }
      document
        .getElementById(targetId)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  protected expandSite(siteId: string): void {
    void this._facade.selectSiteFromList(siteId);
  }

  protected startPointingOnMap(siteId: string): void {
    this._facade.startPointingOnMap(siteId);
  }

  protected isPointingSite(siteId: string): boolean {
    return this.selectedSiteId() === siteId;
  }

  protected getImportAdresse(site: Site): string {
    if (site.adresseImport) {
      return AdressesUtils.formatAdresseFromImport(site.adresseImport);
    }
    if (site.adressePrincipale) {
      return AdressesUtils.formatAdresse(site.adressePrincipale);
    }
    return '-';
  }

  protected getImportParcelles(site: Site): string {
    if (site.parcellesImport?.trim()) {
      return site.parcellesImport;
    }
    const references = site.parcelles
      .map((parcelle) => parcelle.referenceCadastrale)
      .filter(Boolean);
    return references.length > 0 ? references.join(', ') : '-';
  }
}
