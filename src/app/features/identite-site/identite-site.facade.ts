import type { IconEnergyName } from '@shared/components/icons/icon-energy/icon-energy-names';
import { NotificationService } from '@shared/components/notification/notification.service';
import { effect, inject, Injectable } from '@angular/core';
import { Batiment, NiveauHpe } from '@domains/batiment/batiment.model';
import { UpdateSiteValues } from '@domains/sites/sites.models';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { SiteDetailsNavigationFacade } from '@features/site-details-navigation/site-details-navigation.facade';
import { IdentiteSiteFormService } from '@features/identite-site/forms/identite-site.form';
import { injectModal } from '@shared/components/modal/modal.service';
import { CheckSiteWarningComponent } from '@shared/modals/check-site-warning/check-site-warning.component';
import {
  CheckSiteWarningData,
  ErrorDetails,
} from '@shared/modals/check-site-warning/check-site-warning.model';
import {
  ChoixReconfigurationSite,
  ChoixReconfigurationSiteComponent,
} from '@shared/modals/choix-reconfiguration-site/choix-reconfiguration-site.component';
import { ApiBaseService } from '@core/services/api-base.service';
import { getMessageError } from '@shared/tools/error-messages';
import { Tools } from '@shared/tools/tools';
import { NavigationService } from '@core/navigation/navigation.service';
import { EAU } from '@shared/tools/kwh-equivalence.utils';
import { IdentiteSiteStore } from './identite-site.store';
import {
  adresseFieldsFromSelection,
  adresseSelectionFromSite,
} from './models/identite-site-form.model';

@Injectable()
export class IdentiteSiteFacade {
  private readonly _siteDetailsStore = inject(IdentiteSiteStore);
  private readonly _batimentsStore = inject(BatimentStore);
  private readonly _notification = inject(NotificationService);
  private readonly _siteDetailsNavigationFacade = inject(SiteDetailsNavigationFacade);
  private readonly _siteDetailsFormService = inject(IdentiteSiteFormService);
  private readonly _navigation = inject(NavigationService);
  private readonly _modal = injectModal();

  public siteForm = this._siteDetailsFormService.siteForm;

  public readonly batiments = this._siteDetailsStore.batiments;
  public readonly rawSelectedSite = this._siteDetailsStore.rawSelectedSite;
  public readonly selectedSite = this._siteDetailsStore.selectedSite;
  public readonly sitePdls = this._siteDetailsStore.sitePdls;
  public readonly adresseOptions = this._siteDetailsStore.adresseOptions;
  public readonly adresseSuggestionsEmpty =
    this._siteDetailsStore.adresseSuggestionsEmpty;
  public readonly parcellesRefs = this._siteDetailsStore.parcellesRefs;
  public readonly isEditMode = this._siteDetailsStore.isEditMode;
  public readonly surfaceManquanteCount = this._siteDetailsStore.surfaceManquanteCount;
  public readonly maxItemsToShow = this._siteDetailsStore.maxItemsToShow;
  public readonly siteName = this._siteDetailsStore.siteName;
  public readonly hpeCountsByNiveau = this._siteDetailsStore.hpeCountsByNiveau;
  public readonly isVerified = this._siteDetailsStore.isVerified;
  public readonly isNotLocated = this._siteDetailsStore.isNotLocated;
  public readonly adresseDisplay = this._siteDetailsStore.adresseDisplay;
  public readonly canWrite = this._siteDetailsStore.canWrite;
  public readonly canReadPdl = this._siteDetailsStore.canReadPdl;
  public readonly canWritePdl = this._siteDetailsStore.canWritePdl;
  public readonly canDelete = this._siteDetailsStore.canDelete;
  public readonly pdlsGroupedByEnergie = this._siteDetailsStore.pdlsGroupedByEnergie;
  public readonly siteEnergyPdls = this._siteDetailsStore.siteEnergyPdls;
  public readonly siteWaterMeters = this._siteDetailsStore.siteWaterMeters;
  public readonly waterMeterGroups = this._siteDetailsStore.waterMeterGroups;

  constructor() {
    effect(() => {
      this._siteDetailsStore.selectedSite();
      this.hydrateSiteData();
    });
  }

  public getNiveauHpeTooltip(niveau: NiveauHpe): string {
    return this._siteDetailsStore.getNiveauHpeTooltip(niveau);
  }

  public energiesLabel(batiment: Batiment): {
    name: string;
    iconName: IconEnergyName;
  }[] {
    return this._siteDetailsStore.energiesLabel(batiment);
  }

  public remainingParcellesRefs(visibleCount: number): string[] {
    return this.parcellesRefs().slice(visibleCount);
  }

  public remainingEnergiesTooltip(batiment: Batiment): string {
    return this._siteDetailsStore.remainingEnergiesTooltip(batiment);
  }

  public updateSite(payload: UpdateSiteValues) {
    return this._siteDetailsStore.updateSite(payload);
  }

  public setSelectedSiteId(siteId: string | undefined): void {
    this._siteDetailsStore.setSelectedSiteId(siteId);
  }

  public setSelectedBatimentId(batId: string | null): void {
    this._batimentsStore.setSelectedbatiment(batId);
  }

  public async modifySiteData(): Promise<boolean> {
    const rawSite = this.rawSelectedSite();
    if (!rawSite) return false;

    const value = this.siteForm().value();
    const formValues = {
      nom: value.nom,
      usagePrincipal: value.usagePrincipal,
      ...adresseFieldsFromSelection(value.adresse),
    };

    const rawValues: typeof formValues = {
      nom: rawSite.nom,
      usagePrincipal: rawSite.usagePrincipal,
      ...adresseFieldsFromSelection(adresseSelectionFromSite(rawSite)),
    };

    const diff = Tools.getDiff(rawValues, formValues);

    const response = await this.updateSite({
      id: rawSite.id,
      estVerifie: rawSite.estVerifie,
      nom: diff.nom,
      ...(diff.usagePrincipal != null && { usagePrincipal: diff.usagePrincipal }),
      ...(diff.adressePrincipale !== undefined && {
        adressePrincipale: diff.adressePrincipale,
      }),
      ...(diff.adresseManuelle !== undefined && {
        adresseManuelle: diff.adresseManuelle,
      }),
    });

    if (response.status === 'success') {
      this._notification.success({
        description: 'Les modifications du site ont bien été enregistrées.',
      });
      return true;
    }

    if (response.status === 'error') {
      this._notification.error({
        description: getMessageError('ER_001'),
      });
      return false;
    }

    return false;
  }

  hydrateSiteData(): void {
    const raw = this.rawSelectedSite();
    if (raw) {
      this._siteDetailsFormService.hydrateData(raw);
    }
  }

  enterEditMode(): void {
    this._siteDetailsFormService.setReadonly(false);
    this._siteDetailsStore.setIsEditMode(true);
  }

  cancelEdit(): void {
    const raw = this.rawSelectedSite();
    if (raw) {
      this._siteDetailsFormService.hydrateData(raw);
    }
    this._siteDetailsFormService.setReadonly(true);
    this._siteDetailsStore.setIsEditMode(false);
  }

  async saveEdit(): Promise<void> {
    if (this.siteForm().valid()) {
      const success = await this.modifySiteData();
      if (success) {
        this._siteDetailsFormService.setReadonly(true);
        this._siteDetailsStore.setIsEditMode(false);
      }
    } else {
      this._siteDetailsFormService.markAllAsTouched();
    }
  }

  public showBatiment(batId: string): void {
    this._siteDetailsNavigationFacade.showBatiment(batId);
  }

  public goToDeleteSite(siteId: string): void {
    this._navigation.navigate(['sites', siteId, 'delete-site']);
  }

  public goToLocateSite(): void {
    const selectedSiteId = this.selectedSite()?.id;
    if (selectedSiteId) {
      this._navigation.navigate(['localiser-sites'], { selectedSite: selectedSiteId });
    }
  }

  public goToCreatePdl(): void {
    const siteId = this.selectedSite()?.id;
    this._navigation.navigate(
      ['creation-pdl'],
      siteId ? { selectedSiteId: siteId } : undefined,
    );
  }

  public goToCreateWaterMeter(): void {
    const siteId = this.selectedSite()?.id;
    this._navigation.navigate(['creation-pdl'], {
      ...(siteId && { selectedSiteId: siteId }),
      typeEnergie: EAU,
    });
  }

  public goToPdl(pdlId: string): void {
    this._navigation.openInNewTab(['pdl', pdlId, 'identite']);
  }

  public closeDeleteSiteModal(): void {
    this._modal.close();
  }

  public async updateVerified(isVerified: boolean): Promise<void> {
    if (isVerified) {
      const checkResult = await this._siteDetailsStore.verifierSite();
      if (
        checkResult?.status === 'error' &&
        ApiBaseService.isHttpError<ErrorDetails>(checkResult.error, 422)
      ) {
        this._modal.open<void, CheckSiteWarningData>({
          component: CheckSiteWarningComponent,
          type: 'open',
          size: 'small',
          title: 'Des informations sont manquantes',
          data: { details: checkResult.error.error, ctaLabel: 'Retour à la fiche site' },
        });
      }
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
