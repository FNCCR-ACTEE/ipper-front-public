import { computed, inject, Injectable, Signal } from '@angular/core';
import { Dispatcher } from '@ngrx/signals/events';
import { featureCollection } from '@turf/turf';
import { LayerKey, Parcelle } from '@domains/sites/site-creation.models';
import { ModalService } from '@shared/components/modal/modal.service';
import { ValidateRepartitionComponent } from '@shared/modals/validate-repartition/validate-repartition.component';
import { NotificationService } from '@shared/components/notification/notification.service';
import { injectRnbTutorial } from '@shared/modals/tutoriel-rnb/open-rnb-tutorial';
import { Usage, UsagesUtils } from '@shared/tools/usages.utils';
import { SiteStore } from '@domains/sites/sites.store';
import { OpStore } from '@domains/op/op.store';
import { ParcelleRnbsStore } from '@domains/adresses/parcelle-rnbs.store';
import {
  adresseFieldsFromSelection,
  AdresseSelection,
} from '@features/identite-site/models/identite-site-form.model';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { hasError } from '@shared/tools/form.utils';
import { SiteGeometriesService } from './services/site-geometries.service';
import { CreateSiteStore } from './create-site.store';
import { CreateSiteFormService } from './create-site.form';
import { createSiteEvents } from './create-site.events';

@Injectable()
export class CreateSiteFacade {
  private readonly _store = inject(CreateSiteStore);
  private readonly _formService = inject(CreateSiteFormService);
  private readonly _siteStore = inject(SiteStore);
  private readonly _geometryService = inject(SiteGeometriesService);
  private readonly _modalService = inject(ModalService);
  private readonly _notification = inject(NotificationService);
  private readonly _opStore = inject(OpStore);
  private readonly _dispatcher = inject(Dispatcher);
  private readonly _adressesApi = inject(AdressesApiService);
  private readonly _parcelleRnbsStore = inject(ParcelleRnbsStore);

  public readonly openTuto = injectRnbTutorial();

  // Formulaire
  public readonly form = this._formService.form;
  public readonly parcelles = computed(() => this.form.parcelles().value());

  public readonly batiments = computed(() =>
    this._formService.batiments().map(({ id, nom }) => ({ id, nom })),
  );
  public readonly buildingColors = this._formService.buildingColors;

  // State signals (from store)
  public readonly hoveredRnb = this._store.hoveredRnb;
  public readonly selectedRnb = this._store.selectedRnb;
  public readonly selectedBatiment = this._store.selectedBatiment;
  public readonly step = this._store.step;
  public readonly stepNumber = this._store.stepNumber;
  public readonly isSuccess = this._store.isSuccess;
  public readonly siteId = this._store.siteId;

  // Computed signals
  public readonly siteName = this.form.nom().value;
  public readonly siteAdress = computed(() => {
    const adresse = this.form.adressePrincipale().value();
    if (adresse?.source === 'manuelle') return adresse.valeur;
    if (adresse?.source !== 'suggeree') return null;
    return (
      this._store.adresseOptions().find((option) => option.value === adresse.valeur)
        ?.label ?? this._store.getFormattedAdresse(adresse.valeur)()
    );
  });
  public readonly isStepValid = computed(() => {
    const step = this._store.step();
    const form = this.form;
    const stepValidators = [
      form.parcelles().valid() && !this._store.rnbsLoading(),
      form.nom().valid() &&
        form.adressePrincipale().valid() &&
        form.usagePrincipal().valid(),
      true,
      form.batiments().valid(),
      true,
    ];
    return stepValidators[step];
  });
  private readonly _selectedBatimentIndex = computed(() => {
    const selectedId = this._store.selectedBatiment();
    if (selectedId === null || selectedId === 'dissociated') return null;
    return this._formService.batiments().findIndex((b) => b.id === selectedId);
  });
  public readonly canGoToNextBatiment = computed(() => {
    const index = this._selectedBatimentIndex();
    return index !== null && index < this._formService.batiments().length - 1;
  });
  public readonly finalSite = this._store.finalSite;
  public readonly allAdressOptions = this._store.allAdressOptions;
  public readonly adresseOptions = this._store.adresseOptions;
  public readonly adresseSuggestionsEmpty = this._store.adresseSuggestionsEmpty;
  public readonly adressesForRnb = this._store.adressesForRnb;
  private readonly _selectedFormBatiment = computed(() => {
    const index = this._selectedBatimentIndex();
    return index === null ? undefined : this._formService.batiments()[index];
  });
  private readonly _batimentAdresseSuggestions = AdressesUtils.adresseSuggestionsResource(
    {
      enabled: () => this._selectedFormBatiment() !== undefined,
      references: () => this._store.parcellesEntities(),
      rnbIds: () => this._selectedFormBatiment()?.rnbs ?? [],
      fetchSuggestions: (query) => this._adressesApi.getAdresseSuggestions(query),
    },
  );
  public readonly batimentAdresseOptions = computed(() =>
    AdressesUtils.toSuggestionOptions(this._batimentAdresseSuggestions.value()),
  );
  public readonly batimentAdresseSuggestionsEmpty = computed(() =>
    AdressesUtils.isSuggestionsEmpty(
      this._selectedFormBatiment() !== undefined,
      this._batimentAdresseSuggestions,
    ),
  );
  public readonly usageOptions = UsagesUtils.usageOptions;

  // Direct service references
  public readonly opId = this._opStore.selectedOpId;
  public readonly op = this._opStore.selectedOpData;
  public readonly rnbFeatures = this._store.rnbFeatures;
  public readonly rnbFeatureList = computed(() =>
    BatimentFormUtils.toRnbFeatureList(this._formService.batiments(), this.rnbFeatures()),
  );
  public readonly batimentFeatureList = computed(() =>
    BatimentFormUtils.toBatimentFeatureList(this._formService.batiments()),
  );
  public readonly finalBatiments = computed(() =>
    featureCollection([...this.batimentFeatureList().values()].flat()),
  );
  public readonly finalBatimentsIds = computed(() =>
    this.finalBatiments().features.map((f) => String(f.id)),
  );
  public readonly siteFeatureList = this._geometryService.siteFeatureList;

  constructor() {
    this._parcelleRnbsStore.loadForParcelles(this._store.parcellesEntities);
  }

  public markLocalisationStarted(): void {
    const alreadyStarted = this._store.hasStartedLocalisation();
    this._store.markLocalisationStarted();

    if (!alreadyStarted) {
      this.trackOpenedStep(0);
    }
  }

  public isAbandoned(): boolean {
    return (
      !this._store.isSuccess() &&
      (this._store.hasStartedLocalisation() ||
        this._store.parcellesEntities().length > 0 ||
        this.form().dirty())
    );
  }

  // Simple delegations to store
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

  public clearSelectedBatiment(): void {
    this._store.clearSelectedBatiment();
  }

  public goToNextBatiment(): void {
    const index = this._selectedBatimentIndex();
    if (index === null) return;
    const nextBatiment = this._formService.batiments()[index + 1];
    if (nextBatiment) {
      this._store.setSelectedBatiment(nextBatiment.id);
    }
  }

  public getFormattedAdresse(banId: string | null): Signal<string | null> {
    return this._store.getFormattedAdresse(banId);
  }

  public formatBatimentAdresse(adresse: AdresseSelection | null): string | null {
    if (!adresse) return null;
    if (adresse.source === 'manuelle') return adresse.valeur;

    const fromBatiment = this.batimentAdresseOptions().find(
      (option) => option.value === adresse.valeur,
    )?.label;
    if (fromBatiment) return fromBatiment;

    const fromSite = this._store
      .adresseOptions()
      .find((option) => option.value === adresse.valeur)?.label;
    if (fromSite) return fromSite;

    return this._store.getFormattedAdresse(adresse.valeur)();
  }

  // Orchestration methods

  public removeParcelle(parcelleId: string): void {
    this._store.removeParcelle(parcelleId);
    this.form.adressePrincipale().value.set(null);
  }

  public checkForEmptyBatiment(callback: () => void): void {
    if (hasError(this.form.batiments().errors(), 'emptyBatiment')) {
      this._modalService.open<boolean>({
        type: 'open',
        component: ValidateRepartitionComponent,
        title: 'Erreur de configuration',
        size: 'small',
      });
    } else {
      callback();
    }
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
    this.hydrateBatiments(true);
  }

  public addParcelle(parcelle: Parcelle): void {
    this._store.addParcelle(parcelle);
    this._notification.success({
      label: 'Succès',
      description: 'La parcelle a bien été ajoutée',
    });
  }

  public async goToNextStep(): Promise<void> {
    const step = this.step();
    switch (step) {
      case 0:
      case 1:
        this.advanceToNextStep();
        break;

      case 2:
        this.checkForEmptyBatiment(() => {
          this.mergeRnbInBuildingShapes();
          this.advanceToNextStep();
        });
        break;

      case 3:
        this._store.clearSelectedBatiment();
        this.advanceToNextStep();
        break;

      case 4:
        this._store.clearSelectedBatiment();
        this._store.setIsCreating(true);
        try {
          await this.createSite();
          this._store.setIsSuccess(true);
          this._store.incrementStep();
        } catch (error) {
          console.warn(error);
          this._notification.error({
            description: 'La création du site a échoué. Veuillez réessayer.',
          });
        } finally {
          this._store.setIsCreating(false);
        }
        break;
    }
  }

  private advanceToNextStep(): void {
    this._store.incrementStep();
    this.hydrateBatimentsOnRepartitionStep();
    this.trackOpenedStep(this.step());
  }

  private trackOpenedStep(step: number): void {
    const event = this.getTrackEvent(step);

    if (event) {
      this._dispatcher.dispatch(event());
    }
  }

  private getTrackEvent(step: number) {
    switch (step) {
      case 0:
        return createSiteEvents.step1;
      case 1:
        return createSiteEvents.step2;
      case 2:
        return createSiteEvents.step3;
      case 3:
        return createSiteEvents.step4;
      case 4:
        return createSiteEvents.step5;
      default:
        return createSiteEvents.step1;
    }
  }

  public goToPreviousStep(): void {
    this._store.decrementStep();
    this.hydrateBatimentsOnRepartitionStep();
  }

  public goToStepNumber(stepNumber: number): void {
    this._store.goToStepNumber(stepNumber);
    this.hydrateBatimentsOnRepartitionStep();
  }

  /** À l'arrivée sur l'étape de répartition, (re)construit les bâtiments si les RNB ont changé. */
  private hydrateBatimentsOnRepartitionStep(): void {
    if (this.step() === 2) {
      this.hydrateBatiments();
    }
  }

  private hydrateBatiments(force = false): void {
    const rnbGroups = this._store.splitRnbsIntoGroups(force);
    if (rnbGroups === null) return;
    const batiments = BatimentFormUtils.fromRnbGroups(rnbGroups);
    this._formService.setBatiments(batiments);
    if (batiments.length > 0) {
      this._store.setSelectedBatiment(batiments[0].id);
    }
  }

  private mergeRnbInBuildingShapes(): void {
    this._formService.updateBatiments((batiments) =>
      BatimentFormUtils.withMergedEmprises(batiments, this.rnbFeatures()),
    );
  }

  public async createSite(): Promise<void> {
    const formValue = this.form().value();
    const op = this.opId();
    if (op === undefined || op === null) return;

    const adresse = adresseFieldsFromSelection(formValue.adressePrincipale);
    const response = await this._siteStore.create({
      opId: op,
      nom: formValue.nom,
      estVerifie: formValue.estVerifie,
      usagePrincipal: formValue.usagePrincipal as Usage,
      adressePrincipale: adresse.adressePrincipale,
      adresseManuelle: adresse.adresseManuelle,
      parcelles: formValue.parcelles,
      batiments: formValue.batiments.map((batiment) =>
        BatimentFormUtils.toBatimentPayload(batiment),
      ),
    });

    if (response.status !== 'success') {
      throw response.status === 'error'
        ? response.error
        : new Error('Création du site annulée');
    }

    this._store.setSiteId(response.value.id);
  }

  public redirectToRnb(): void {
    window.open('https://rnb.beta.gouv.fr/', '_blank');
  }
}
