import { computed, inject, Injectable } from '@angular/core';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { ParcelleRnbsStore } from '@domains/adresses/parcelle-rnbs.store';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { Parcelle } from '@domains/sites/site-creation.models';
import { SiteStore } from '@domains/sites/sites.store';
import { adresseFieldsFromSelection } from '@features/identite-site/models/identite-site-form.model';
import { injectModal } from '@shared/components/modal/modal.service';
import { ReconfigurationParcellesStore } from './reconfiguration-parcelles.store';
import { ReconfigurationParcellesFormService } from './reconfiguration-parcelles.form';
import { ParcelleDeletionImpact } from './reconfiguration-parcelles.models';
import { ConfirmRemoveParcelleComponent } from './modals/confirm-remove-parcelle/confirm-remove-parcelle.component';

const RECONFIGURATION_PARCELLES_TOTAL_STEPS = 3;

@Injectable()
export class ReconfigurationParcellesFacade {
  private readonly _store = inject(ReconfigurationParcellesStore);
  private readonly _formService = inject(ReconfigurationParcellesFormService);
  private readonly _siteStore = inject(SiteStore);
  private readonly _batimentStore = inject(BatimentStore);
  private readonly _parcelleRnbsStore = inject(ParcelleRnbsStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _modal = injectModal();

  public readonly form = this._formService.form;
  public readonly parcelles = this._formService.parcelles;
  public readonly initialParcelles = this._formService.initialParcelles;
  public readonly adresseUpdateRequired = this._formService.adresseUpdateRequired;

  public readonly step = this._store.step;
  public readonly totalSteps = RECONFIGURATION_PARCELLES_TOTAL_STEPS;
  public readonly isLoaded = this._store.isLoaded;
  public readonly isSuccess = this._store.isSuccess;
  public readonly siteName = computed(() => this._store.site()?.nom ?? '');
  public readonly siteLoaded = this._store.siteLoaded;
  public readonly isSaving = this._siteStore.updateIsPending;
  public readonly initialMapCenter = this._store.initialMapCenter;
  public readonly siteFeatureList = this._store.siteFeatureList;
  public readonly initialAdresse = this._store.initialAdresse;
  public readonly rnbFeatures = this._store.rnbFeatures;
  public readonly pendingParcelles = this._store.pendingParcelles;
  public readonly adresseOptions = this._store.adresseOptions;
  public readonly adresseSuggestionsEmpty = this._store.adresseSuggestionsEmpty;

  public readonly siteRecap = this._store.siteRecap;
  public readonly hasRemovedParcelles = this._store.hasRemovedParcelles;
  public readonly finalSite = this._store.finalSite;
  public readonly finalBatiments = this._store.finalBatiments;
  public readonly finalBatimentsIds = this._store.finalBatimentsIds;

  public readonly isStepValid = computed(() => {
    const form = this.form;
    switch (this.step()) {
      case 1:
        return form.parcelles().valid() && !this._store.rnbsLoading();
      case 2:
        return (
          form.nom().valid() &&
          form.adressePrincipale().valid() &&
          form.usagePrincipal().valid()
        );
      default:
        return true;
    }
  });

  constructor() {
    this._parcelleRnbsStore.loadForParcelles(this._formService.parcelles);
  }

  public selectSite(siteId: string): void {
    this._siteStore.setSelectedSiteId(siteId);
  }

  public async load(): Promise<void> {
    const site = this._store.site();
    if (!site) return;
    const batiments = await this._batimentStore.fetchSiteBatiments(site.id);
    this._formService.hydrate(site, batiments);
    this._store.setLoaded();
  }

  public addParcelle(parcelle: Parcelle): void {
    this._store.addParcelleShapes([parcelle]);
    this._formService.addParcelle(parcelle.referenceCadastrale);
  }

  public async removeParcelle(reference: string): Promise<void> {
    const impact = this._store.parcelleDeletionImpacts()[reference];
    if (impact && impact.batiments.length > 0) {
      const count = impact.batiments.length;
      const isConfirmed = await this._modal.open<boolean, ParcelleDeletionImpact>({
        type: 'open',
        component: ConfirmRemoveParcelleComponent,
        title:
          count === 1
            ? 'Supprimer la parcelle et son bâtiment ?'
            : `Supprimer la parcelle et ses ${count} bâtiments ?`,
        size: 'small',
        data: impact,
      });
      if (!isConfirmed) return;
    }
    this._formService.removeParcelle(reference);
  }

  public restoreParcelle(reference: string): void {
    this._formService.restoreParcelle(reference);
  }

  public resolveParcelles(parcelles: Parcelle[]): void {
    this._store.addParcelleShapes(parcelles);
  }

  public async goToNextStep(): Promise<void> {
    if (this.step() < this.totalSteps) {
      this._store.goToNextStep();
      return;
    }
    // En cas d'erreur serveur, on reste sur l'étape de récapitulatif.
    if (await this.save()) {
      this._store.setSuccess();
    }
  }

  public goToPreviousStep(): void {
    this._store.goToPreviousStep();
  }

  public goToStep(step: number): void {
    this._store.goToStep(step);
  }

  public leave(): void {
    this._navigation.goToPreviousMainPage();
  }

  public goToSite(): void {
    const siteId = this._store.site()?.id;
    if (!siteId) return;
    this._navigation.navigate([IpperRoutes.SITES, siteId, 'identite']);
  }

  public goToReconfigurationBatiment(): void {
    const siteId = this._store.site()?.id;
    if (!siteId) return;
    this._navigation.navigate([IpperRoutes.SITES, siteId, 'configurer-batiments']);
  }

  public goToSites(): void {
    this._navigation.goTo(IpperRoutes.SITES);
  }

  private async save(): Promise<boolean> {
    const site = this._store.site();
    if (!site || this.isSaving()) return false;
    const formValue = this.form().value();

    const response = await this._siteStore.update({
      id: site.id,
      nom: formValue.nom,
      usagePrincipal: formValue.usagePrincipal || undefined,
      ...adresseFieldsFromSelection(formValue.adressePrincipale),
      parcelles: formValue.parcelles,
      batiments: this._store.keptBatiments().map((batiment) => ({
        id: batiment.id,
        ...BatimentFormUtils.toBatimentPayload(batiment),
      })),
    });
    return response.status === 'success';
  }
}
