import { computed, inject, Injectable } from '@angular/core';
import { AdressesStore } from '@domains/adresses/adresses.store';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { BatimentStore } from '@domains/batiment/batiment.store';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { LayerKey } from '@domains/sites/site-creation.models';
import { SiteStore } from '@domains/sites/sites.store';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { adresseFieldsFromSelection } from '@features/identite-site/models/identite-site-form.model';
import { injectRnbTutorial } from '@shared/modals/tutoriel-rnb/open-rnb-tutorial';
import { hasError } from '@shared/tools/form.utils';
import {
  ReconfigurationBatimentStore,
  toRnbFeature,
} from './reconfiguration-batiment.store';
import { ReconfigurationBatimentFormService } from './reconfiguration-batiment.form';

@Injectable()
export class ReconfigurationBatimentFacade {
  private readonly _store = inject(ReconfigurationBatimentStore);
  private readonly _formService = inject(ReconfigurationBatimentFormService);
  private readonly _siteStore = inject(SiteStore);
  private readonly _batimentStore = inject(BatimentStore);
  private readonly _adressesStore = inject(AdressesStore);
  private readonly _navigation = inject(NavigationService);
  public readonly openTuto = injectRnbTutorial();

  public readonly step = this._store.step;
  public readonly totalSteps = this._store.totalSteps;
  public readonly isSuccess = this._store.isSuccess;
  public readonly isLoaded = this._store.isLoaded;
  public readonly isSaving = this._siteStore.updateIsPending;

  public readonly form = this._formService.form;
  public readonly initialFormValue = this._formService.initialModel;
  public readonly initialBatiments = this._formService.initialBatiments;
  public readonly batiments = computed(() =>
    this._formService.batiments().map(({ id, nom }) => ({ id, nom })),
  );
  public readonly buildingColors = this._formService.buildingColors;
  public readonly modifiedBatimentIds = this._formService.modifiedBatimentIds;
  public readonly newBatimentIds = this._formService.newBatimentIds;
  public readonly isStepValid = computed(() => {
    switch (this.step()) {
      case 1:
        return (
          this.batiments().length > 0 &&
          !hasError(this.form.batiments().errors(), 'emptyBatiment')
        );
      case 2:
        return this.form.batiments().valid();
      default:
        return true;
    }
  });

  public readonly hoveredRnb = this._store.hoveredRnb;
  public readonly selectedRnb = this._store.selectedRnb;
  public readonly selectedBatiment = this._store.selectedBatiment;
  public readonly rnbFeatures = this._store.rnbFeatures;
  public readonly rnbFeatureList = this._store.rnbFeatureList;
  public readonly batimentFeatureList = this._store.batimentFeatureList;
  public readonly adressesForRnb = this._store.adressesForRnb;
  public readonly batimentAdresseOptions = this._store.batimentAdresseOptions;
  public readonly batimentImportAdresse = this._store.batimentImportAdresse;
  public readonly batimentAdresseSuggestionsEmpty =
    this._store.batimentAdresseSuggestionsEmpty;
  public readonly reconfigurationDiff = this._store.reconfigurationDiff;
  public readonly batimentRecaps = this._store.batimentRecaps;
  public readonly unassignedRnbs = this._store.unassignedRnbs;
  public readonly canGoToNextBatiment = this._store.canGoToNextBatiment;
  public readonly site = this._store.site;
  public readonly siteLoaded = this._store.siteLoaded;
  public readonly siteName = computed(() => this.site()?.nom ?? '');
  public readonly siteAdress = this._store.siteAdress;
  public readonly batimentIdsWithPdl = this._store.batimentIdsWithPdl;
  public readonly siteFeatureList = this._store.siteFeatureList;
  public readonly successSummary = this._store.successSummary;
  public readonly finalSite = this._store.finalSite;
  public readonly finalBatiments = this._store.finalBatiments;
  public readonly finalBatimentsIds = this._store.finalBatimentsIds;

  public selectSite(siteId: string): void {
    this._siteStore.setSelectedSiteId(siteId);
  }

  public async load(): Promise<void> {
    const site = this.site();
    if (!site) return;
    const siteId = site.id;
    const [batiments, rnbsPerParcelle] = await Promise.all([
      this._batimentStore.fetchSiteBatiments(siteId),
      Promise.all(
        site.parcelles.map((parcelle) =>
          this._adressesStore.getRnbsByParcelle(parcelle.referenceCadastrale),
        ),
      ),
    ]);
    const rnbs = [
      ...new Map(rnbsPerParcelle.flat().map((rnb) => [rnb.rnbId, rnb])).values(),
    ];

    this._formService.hydrate(site, batiments);
    this._store.load({
      selectedBatiment: batiments[0]?.id ?? null,
      rnbFeatures: rnbs.map((rnb) =>
        toRnbFeature(rnb.emprise, {
          id: rnb.rnbId,
          parcelleId: siteId,
          point: rnb.position,
        }),
      ),
      adresseListPerRnb: new Map(
        rnbs.map((rnb) => [
          rnb.rnbId,
          rnb.adresses.map((a) =>
            AdressesUtils.convertRnbAdresstoAdress(a, rnb.position),
          ),
        ]),
      ),
    });
  }

  public setHoveredRnb(rnbId: string | null): void {
    if (rnbId === null) this._store.clearHoveredRnb();
    else this._store.setHoveredRnb(rnbId);
  }

  public setSelectedRnb(rnbId: string | null): void {
    if (rnbId === null) this._store.clearSelectedRnb();
    else this._store.setSelectedRnb(rnbId);
  }

  public setSelectedBatiment(batimentId: LayerKey | null): void {
    if (batimentId === null) this._store.clearSelectedBatiment();
    else this._store.setSelectedBatiment(batimentId);
  }

  public moveRnb(rnbId: string, layerKey: LayerKey): void {
    this._formService.updateBatiments((batiments) =>
      BatimentFormUtils.moveRnb(batiments, rnbId, layerKey),
    );
  }

  public createBatimentFromRnb(rnbId: string): void {
    this._formService.updateBatiments((batiments) =>
      BatimentFormUtils.createBatimentFromRnb(batiments, rnbId),
    );
  }

  public resetRepartition(): void {
    this._formService.resetBatiments();
    this._store.clearSelectedRnb();
    const firstBatiment = this._formService.batiments()[0];
    if (firstBatiment) this._store.setSelectedBatiment(firstBatiment.id);
    else this._store.clearSelectedBatiment();
  }

  public async goToNextStep(): Promise<void> {
    if (this.step() === 1) {
      this._formService.updateBatiments((batiments) =>
        BatimentFormUtils.withMergedEmprises(batiments, this.rnbFeatures()),
      );
    }
    if (this.step() < this.totalSteps()) {
      this._store.goToNextStep();
      return;
    }
    // En cas d'erreur serveur, on reste sur l'étape de récapitulatif.
    if (await this.saveReconfiguration()) {
      this._store.setSuccess();
    }
  }

  public goToNextBatiment(): void {
    const index = this._store.selectedBatimentIndex();
    if (index === null) return;
    const nextBatiment = this._formService.batiments()[index + 1];
    if (nextBatiment) this._store.setSelectedBatiment(nextBatiment.id);
  }

  public goToPreviousStep(): void {
    this._store.goToPreviousStep();
  }

  public goToStep(step: number): void {
    this._store.goToStep(step);
  }

  private async saveReconfiguration(): Promise<boolean> {
    const site = this.site();
    if (!site || this.isSaving()) return false;
    const formValue = this.form().value();
    const initialBatimentIds = new Set(
      this._formService.initialBatiments().map((batiment) => batiment.id),
    );

    const response = await this._siteStore.update({
      id: site.id,
      nom: formValue.nom,
      usagePrincipal: formValue.usagePrincipal || undefined,
      ...adresseFieldsFromSelection(formValue.adressePrincipale),
      parcelles: formValue.parcelles,
      batiments: formValue.batiments.map((batiment) => ({
        // Les nouveaux bâtiments ont un id généré côté front : on ne l'envoie pas.
        ...(initialBatimentIds.has(batiment.id) && { id: batiment.id }),
        ...BatimentFormUtils.toBatimentPayload(batiment),
      })),
    });
    return response.status === 'success';
  }

  public leave(): void {
    this._navigation.goToPreviousMainPage();
  }

  public goToCreatePdl(): void {
    const siteId = this.site()?.id;
    if (!siteId) return;
    this._navigation.navigate([IpperRoutes.PDL_CREATION], { selectedSiteId: siteId });
  }

  public goToSite(): void {
    const siteId = this.site()?.id;
    if (!siteId) return;
    this._navigation.navigate([IpperRoutes.SITES, siteId, 'identite']);
  }

  public goToSites(): void {
    this._navigation.goTo(IpperRoutes.SITES);
  }
}
