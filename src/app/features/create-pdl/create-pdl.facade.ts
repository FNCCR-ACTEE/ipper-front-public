import { computed, inject, Injectable, linkedSignal } from '@angular/core';
import { ONE_DAY_IN_MS } from '@shared/tools/tools';
import { KpisStore } from '@domains/kpis/kpis.store';
import { Router } from '@angular/router';
import { Dispatcher } from '@ngrx/signals/events';
import { TYPE_DISTRIBUTION } from '@domains/pdls/models/pdl-type-distribution.model';
import {
  TYPE_RATTACHEMENT,
  TypeRattachement,
} from '@domains/pdls/models/pdl-type-rattachement.model';
import {
  ENERGIE_CATEGORY,
  TypeEnergie,
} from '@domains/pdls/models/pdl-type-energie.model';
import { PdlVerificationResult } from '@domains/pdls/models/pdl-verification.model';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { SaisieConsommationEauFacade } from '@features/saisie-consommation-eau/saisie-consommation-eau.facade';

import { OpStore } from '../../domains/op/op.store';
import { PdlSelectSiteStore } from '../pdl-select-site/pdl-select-site.store';
import { createPdlTunnelSteps } from './create-pdl-tunnel-steps.constants';
import { createPdlEvents } from './create-pdl.events';
import { REPARTITION_STEP } from './create-pdl.model';
import {
  buildPdlSuccessDescription,
  buildWaterMeterSuccessDescription,
} from './create-pdl.utils';
import { CreatePdlStore } from './create-pdl.store';
import { PdlIdentifierCheckFormService } from './services/pdl-identifier-check-form.service';

@Injectable()
export class CreatePdlFacade {
  private readonly formService = inject(PdlSignalFormService);
  private readonly identifierCheckFormService = inject(PdlIdentifierCheckFormService);
  private readonly createPdlStore = inject(CreatePdlStore);
  private readonly pdlSelectSiteStore = inject(PdlSelectSiteStore, { optional: true });
  private readonly kpisStore = inject(KpisStore);
  private readonly _opStore = inject(OpStore);
  private readonly _router = inject(Router);
  private readonly navigationService = inject(NavigationService);
  private readonly _dispatcher = inject(Dispatcher);
  private readonly _saisieConsommationEau = inject(SaisieConsommationEauFacade);

  protected readonly preferredOp = this._opStore.selectedOpId;
  public readonly currentStep = this.createPdlStore.currentStep;
  public readonly isRattachementChoiceShown =
    this.createPdlStore.isRattachementChoiceShown;
  public readonly isSuccess = this.createPdlStore.isSuccess;
  public readonly lastCreatedPdlId = this.createPdlStore.lastCreatedPdlId;
  public readonly pdls = this.createPdlStore.pdlListEntities;
  public readonly pdlIsLoading = this.createPdlStore.pdlListIsLoading;
  public readonly typeEnergies = this.createPdlStore.typeEnergiesValue;
  public readonly categoriesReseauDistribution =
    this.createPdlStore.categoriesReseauDistribution;
  public readonly isWaterMeter = this.formService.isWaterMeter;
  public readonly checkingPdlIdentifier = this.formService.isCheckingIdentifier;
  public readonly isFromSite = this.createPdlStore.isFromSite;
  public readonly verifiedPdlIdentifier = this.createPdlStore.verifiedPdlIdentifier;
  public readonly pdlVerificationResult = this.createPdlStore.pdlVerificationResult;
  public readonly totalPercentage = this.formService.totalPercentage;
  public readonly repartitionType = this.formService.repartitionType;
  public readonly missedPercentage = this.formService.missedPercentage;
  public readonly pdlIdentifierVerified = this.createPdlStore.pdlIdentifierVerified;
  public readonly pdlIdentifierNotFound = this.createPdlStore.pdlIdentifierNotFound;

  public readonly form = this.formService.form;
  public readonly armoireForm = this.formService.form.armoire;
  public readonly armoireAdresseSuggestions = this.formService.armoireAdresseSuggestions;
  public readonly checkForm = this.identifierCheckFormService.form;
  public readonly hasContrat = this.formService.hasContrat;

  public readonly typeEnergieSelected = computed(
    () => this.formService.model().typeEnergie || undefined,
  );
  public readonly typeCode = computed(() => this.formService.model().typeEnergie ?? '');
  public readonly typeEnergieSelectedInfo = this.formService.typeEnergieInfo;
  public readonly isEnergyEligibleForConsent = computed(
    () => this.typeCode() === 'electricite' && this.formService.model().estCommunicant,
  );

  public readonly typeRattachement = computed(
    () => this.formService.model().typeRattachement,
  );
  public readonly isEclairagePublic = computed(
    () => this.typeRattachement() === TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE,
  );
  public readonly steps = computed(() => createPdlTunnelSteps(this.typeRattachement()));
  public readonly pdlIdentifier = computed(() => this.formService.model().pdlIdentifier);
  public readonly pdlName = computed(() =>
    this.formService.model().customIdentifier.trim(),
  );
  public readonly armoireName = computed(() =>
    this.formService.model().armoire.nom.trim(),
  );

  public readonly selectedSiteId = computed(
    () => this.formService.model().distribution.items[0]?.siteId ?? null,
  );

  public readonly isWithPDLNumberVerification =
    this.formService.withPdlNumberVerification;

  public readonly waterMeterSuccessDescription = computed(() =>
    buildWaterMeterSuccessDescription(
      this.formService.model().pdlIdentifier,
      this.formService.model().distribution.items,
      this.formService.totalPercentage(),
    ),
  );

  public readonly pdlSuccessDescription = computed(() =>
    buildPdlSuccessDescription(
      this.formService.model().pdlIdentifier,
      this.formService.model().distribution.items,
      this.formService.totalPercentage(),
    ),
  );

  public isAbandoned(): boolean {
    return (
      !this.createPdlStore.isSuccess() &&
      (!!this.typeEnergieSelected() || this.form().dirty())
    );
  }

  private readonly _allFormFields = computed(() => {
    const f = this.formService.form;
    return [
      f.pdlIdentifier(),
      f.customIdentifier(),
      f.distributeurEau(),
      f.estCommunicant(),
      f.unit(),
      f.volumeDeStockage(),
      f.marqueModele(),
      f.dateMiseEnService(),
      f.position(),
      f.description(),
      f.descriptionEquipements(),
      f.contrat.identifiant(),
      f.contrat.fournisseur(),
      f.contrat.dateDebut(),
      f.contrat.dateFin(),
      f.contrat.puissanceSouscrite(),
      f.contrat.tarif(),
      f.contrat.optionTarifaire(),
      f.contrat.prestataireReseau(),
      f.contrat.sousStationAssociee(),
      f.contrat.consommationAnnuelleReference(),
      f.contrat.profilConsommation(),
    ].filter((field) => !field.hidden());
  });

  readonly nbRequired = computed(
    () => this._allFormFields().filter((f) => f.required()).length,
  );
  readonly nbRequiredCompleted = computed(
    () => this._allFormFields().filter((f) => f.required() && f.valid()).length,
  );
  readonly nbOptional = computed(
    () => this._allFormFields().filter((f) => !f.required()).length,
  );
  readonly nbOptionalCompleted = computed(
    () =>
      this._allFormFields().filter((f) => !f.required() && !!f.value() && f.valid())
        .length,
  );
  readonly requiredIsComplete = computed(
    () => this.nbRequired() > 0 && this.nbRequired() === this.nbRequiredCompleted(),
  );
  readonly optionalIsComplete = computed(
    () => this.nbOptional() > 0 && this.nbOptional() === this.nbOptionalCompleted(),
  );

  isCurrentStepValid = computed(() => {
    switch (this.currentStep()) {
      case 1:
        if (this.isRattachementChoiceShown()) {
          return this.typeRattachement() !== null;
        }
        return (
          this.formService.form.typeEnergie().valid() &&
          this.typeEnergieSelectedInfo() !== undefined
        );
      case 2:
        if (this.isWithPDLNumberVerification() && !this.pdlIdentifierVerified()) {
          return false;
        }
        return this._allFormFields().every((field) => field.valid());
      case 3:
        if (this.isEclairagePublic()) {
          return this.armoireForm().valid();
        }
        return this.formService.model().distribution.items.length > 0;
      case 4:
        return (
          this.form.distribution().valid() &&
          this.formService.totalPercentage() <= 100 &&
          this.formService.totalPercentage() > 0
        );
      default:
        return false;
    }
  });

  readonly formHeaderTitle = computed(() =>
    this.typeEnergieSelectedInfo()?.typeReseau ===
      TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION || this.isWaterMeter()
      ? 'Informations du compteur'
      : 'Saisissez les informations du point de livraison',
  );

  readonly getPdlIdentifierInfoMesage = computed(() => {
    const selectedEnergy = this.typeEnergieSelectedInfo()?.category;
    const isRfuOrRcu =
      selectedEnergy === ENERGIE_CATEGORY.RCU || selectedEnergy === ENERGIE_CATEGORY.RFU;
    const isElecOrGaz =
      selectedEnergy === ENERGIE_CATEGORY.ELECTRICITE ||
      selectedEnergy === ENERGIE_CATEGORY.GAZ_NATUREL;

    if (this.isWaterMeter()) {
      return 'Numéro du compteur, visible sur le cadran ou sur la facture d’eau. Ajoutez seulement le compteur général : un sous-compteur placé derrière ferait compter la même eau deux fois.';
    }
    if (isRfuOrRcu) {
      return "Correspond à l'identifiant du réseau de chaleur ou de froid attribué par votre exploitant.";
    } else if (isElecOrGaz) {
      return 'Composé généralement de 14 chiffres, ce numéro figure sur vos factures ou sur le compteur.';
    }
    return "Identifiant associé à ce point d'énergie, qu'il s'agisse d'un identifiant fournisseur (si existant) ou d'un identifiant interne permettant de retrouver la cuve, la chaufferie ou le stock.";
  });

  readonly dateDebutMax = computed(() => {
    const dateFin = this.formService.form.contrat.dateFin().value();
    return dateFin ? new Date(dateFin.getTime() - ONE_DAY_IN_MS) : null;
  });

  readonly dateFinMin = computed(() => {
    const dateDebut = this.formService.form.contrat.dateDebut().value();
    return dateDebut ? new Date(dateDebut.getTime() + ONE_DAY_IN_MS) : null;
  });

  selectedCategory = linkedSignal<string | undefined>(() => {
    if (this.typeEnergieSelectedInfo()?.typeReseau === TYPE_DISTRIBUTION.HORS_RESEAU) {
      return this.typeEnergieSelectedInfo()?.category;
    }
    return undefined;
  });

  displayedTypeEnergies = computed<TypeEnergie[]>(() => {
    const selectedCategory = this.selectedCategory();
    if (!selectedCategory) return [];
    return (this.typeEnergies() || []).filter(
      (typeEnergie: TypeEnergie) => typeEnergie.category === selectedCategory,
    );
  });

  showSubTypes = computed<boolean>(() => this.selectedCategory() !== undefined);

  pdlConsumptionType = computed<string>(() =>
    this.typeEnergieSelectedInfo()?.typeReseau ===
    TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION
      ? 'consommation'
      : 'livraison',
  );

  public async verifyPdlIdentifier(value: string): Promise<void> {
    const result = await this.formService.verifyPdlIdentifier(value);
    this.setVerifiedPdlIdentifier(value, result);
    if (result.exists) {
      this.formService.prefillFromVerification(value, result.data);
    }
  }

  setVerifiedPdlIdentifier(value: string, result: PdlVerificationResult): void {
    this.createPdlStore.setVerifiedPdlIdentifier(value, result);
  }

  clearVerifiedPdlIdentifier(): void {
    this.createPdlStore.clearVerifiedPdlIdentifier();
    this.formService.clearPrefilledFields();
    this.identifierCheckFormService.reset();
  }

  public createPdl(): void {
    const data = this.formService.getPayload();
    void this.createPdlStore.createPdl(data);
  }

  setSelectedSiteId(siteId: string): void {
    const currentSiteId = this.selectedSiteId();
    if (currentSiteId && currentSiteId !== siteId) {
      this.formService.removeSiteFromDistribution(currentSiteId);
    }
    if (!currentSiteId || currentSiteId !== siteId) {
      this.formService.addSiteToDistribution(siteId);
    }
  }

  setFromSiteId(siteId: string): void {
    this.createPdlStore.setIsFromSite(true);
    this.formService.addSiteToDistribution(siteId);
  }

  setTypeRattachement(typeRattachement: TypeRattachement): void {
    this.formService.setTypeRattachement(typeRattachement);
  }

  searchArmoireAdresse(text: string): void {
    this.formService.searchArmoireAdresse(text);
  }

  setTypeEnergieSelected(typeEnergie: string | undefined): void {
    this.clearVerifiedPdlIdentifier();
    this.formService.setTypeEnergie(typeEnergie ?? '');
  }

  updateBatimentPercentage(batimentId: string, percentage: string): void {
    this.formService.updateBatimentPercentage(batimentId, percentage);
  }

  public goToNextStep(): void {
    if (this._hasRattachementChoice() && !this.isRattachementChoiceShown()) {
      this.createPdlStore.showRattachementChoice();
      return;
    }

    switch (this.currentStep()) {
      case 1:
        this._dispatcher.dispatch(createPdlEvents.step1());
        break;
      case 2:
        this._dispatcher.dispatch(createPdlEvents.step2());
        break;
      case 3:
        this._dispatcher.dispatch(createPdlEvents.step3());
        break;
      case 4:
        this._dispatcher.dispatch(createPdlEvents.step4());
        break;
    }

    if (this.currentStep() < this.steps().length) {
      this.createPdlStore.hideRattachementChoice();
      this.createPdlStore.setCurrentStep(this.currentStep() + 1);
      if (this.currentStep() === REPARTITION_STEP) {
        this.formService.prefillSingleSiteDistribution();
      }
    } else {
      this.createPdl();
    }
  }

  public goToPreviousStep(): void {
    if (this.isRattachementChoiceShown()) {
      this.createPdlStore.hideRattachementChoice();
      return;
    }
    if (this.currentStep() > 1) {
      this.createPdlStore.setCurrentStep(this.currentStep() - 1);
      if (this.currentStep() === 1 && this._hasRattachementChoice()) {
        this.createPdlStore.showRattachementChoice();
      }
    }
  }

  private _hasRattachementChoice(): boolean {
    return this.currentStep() === 1 && !this.formService.form.typeRattachement().hidden();
  }

  public goToStep(step: number): void {
    this.createPdlStore.goToStep(step);
  }

  goBackToPdl(): void {
    void this._router.navigate(['app', this.preferredOp(), 'pdl']);
  }

  resetPdlCreation(fromSite: boolean): void {
    this.formService.reset(fromSite);
    this.identifierCheckFormService.reset();
    this.createPdlStore.resetPdlCreation();
    this.pdlSelectSiteStore?.setSearchQuery('');
  }

  backToSite(fromSiteId: string): void {
    this.navigationService.navigate(['sites', fromSiteId, 'identite']);
  }

  backToPdlListClicked(): void {
    this.navigationService.goTo(IpperRoutes.PDL);
  }

  openCreatedPdl(): void {
    const pdlId = this.lastCreatedPdlId();
    if (pdlId) {
      this.navigationService.navigate(['pdl', pdlId, 'identite']);
    }
  }

  addConsumption(): void {
    const pdlId = this.lastCreatedPdlId();
    if (pdlId && this.isWaterMeter()) {
      void this._saisieConsommationEau.open(pdlId);
      return;
    }
    if (pdlId) {
      this.navigationService.navigate(['pdl', pdlId, 'consommations'], {
        openConsumption: pdlId,
      });
    }
  }
}
