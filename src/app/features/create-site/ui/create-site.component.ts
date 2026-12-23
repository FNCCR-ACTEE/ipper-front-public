import { Component, inject, signal } from '@angular/core';
import { Parcelle } from '@domains/sites/site-creation.models';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { HeaderTunnelComponent } from '@shared/components/tunnel/header-tunnel.component';
import { MapComponent } from '@shared/components/map/map.component';
import { NavigationService } from '@core/navigation/navigation.service';
import { DefinitionBatimentsComponent } from '@shared/components/site/definition-batiments/definition-batiments.component';
import { MapBatimentsComponent } from '@shared/components/site/map-batiments/map-batiments.component';
import { FormulaireBatimentsComponent } from '@shared/components/site/formulaire-batiments/formulaire-batiments.component';
import { DefinitionParcellesComponent } from '@shared/components/site/definition-parcelles/definition-parcelles.component';
import { MapParcellesComponent } from '@shared/components/site/map-parcelles/map-parcelles.component';
import { IdentificationSiteComponent } from '@shared/components/site/identification-site/identification-site.component';
import { TunnelStepperComponent } from '@shared/components/tunnel-stepper/tunnel-stepper.component';
import { RecapitulatifBatimentsComponent } from './recapitulatif-batiments/recapitulatif-batiments.component';
import { CreationSiteSuccessComponent } from './creation-site-success/creation-site-success.component';
import { CreateSiteFacade } from '../create-site.facade';
import { CREATE_SITE_STEPS } from '../create-site-steps.constants';

@Component({
  selector: 'ipper-create-site',
  imports: [
    HeaderTunnelComponent,
    TunnelStepperComponent,
    IconComponent,
    DefinitionParcellesComponent,
    MapParcellesComponent,
    IdentificationSiteComponent,
    DefinitionBatimentsComponent,
    MapBatimentsComponent,
    FormulaireBatimentsComponent,
    RecapitulatifBatimentsComponent,
    CreationSiteSuccessComponent,
    MapComponent,
    ButtonDirective,
  ],
  templateUrl: './create-site.component.html',
  styleUrl: './create-site.component.less',
})
export class CreateSiteComponent {
  mapPosition = signal<[number, number] | null>(null);

  private _navigationService = inject(NavigationService);
  private _facade = inject(CreateSiteFacade);

  protected readonly steps = CREATE_SITE_STEPS;
  protected readonly step = this._facade.step;
  protected readonly stepNumber = this._facade.stepNumber;
  protected readonly isSuccess = this._facade.isSuccess;
  protected readonly isStepValid = this._facade.isStepValid;
  protected readonly canGoToNextBatiment = this._facade.canGoToNextBatiment;
  protected readonly finalBatiments = this._facade.finalBatiments;
  protected readonly finalSite = this._facade.finalSite;
  protected readonly finalBatimentsIds = this._facade.finalBatimentsIds;

  protected readonly form = this._facade.form;
  protected readonly parcelles = this._facade.parcelles;
  protected readonly adresseOptions = this._facade.adresseOptions;
  protected readonly adresseSuggestionsEmpty = this._facade.adresseSuggestionsEmpty;

  protected readonly hoveredRnb = this._facade.hoveredRnb;
  protected readonly selectedRnb = this._facade.selectedRnb;
  protected readonly selectedBatiment = this._facade.selectedBatiment;
  protected readonly buildingColors = this._facade.buildingColors;
  protected readonly batiments = this._facade.batiments;
  protected readonly batimentsField = this._facade.form.batiments;
  protected readonly rnbFeatures = this._facade.rnbFeatures;
  protected readonly rnbFeatureList = this._facade.rnbFeatureList;
  protected readonly batimentFeatureList = this._facade.batimentFeatureList;
  protected readonly siteFeatureList = this._facade.siteFeatureList;
  protected readonly siteName = this._facade.siteName;
  protected readonly siteAdress = this._facade.siteAdress;
  protected readonly adressesForRnb = this._facade.adressesForRnb;
  protected readonly batimentAdresseOptions = this._facade.batimentAdresseOptions;
  protected readonly batimentAdresseSuggestionsEmpty =
    this._facade.batimentAdresseSuggestionsEmpty;

  addParcelle(parcelle: Parcelle): void {
    this._facade.addParcelle(parcelle);
  }

  removeParcelle(parcelleId: string): void {
    this._facade.removeParcelle(parcelleId);
  }

  markLocalisationStarted(): void {
    this._facade.markLocalisationStarted();
  }

  openRNBTutorial(): void {
    this._facade.openTuto(true);
  }

  setHoveredRnb(rnbId: string | null): void {
    this._facade.setHoveredRnb(rnbId);
  }

  setSelectedRnb(rnbId: string | null): void {
    this._facade.setSelectedRnb(rnbId);
  }

  setSelectedBatiment(batimentId: string | null): void {
    this._facade.setSelectedBatiment(batimentId);
  }

  moveRnb(event: { rnbId: string; layerKey: string }): void {
    this._facade.moveRnb(event.rnbId, event.layerKey);
  }

  createBatimentFromRnb(rnbId: string): void {
    this._facade.createBatimentFromRnb(rnbId);
  }

  resetRepartition(): void {
    this._facade.resetRepartition();
  }

  leaveTunnel(): void {
    this._navigationService.goToPreviousMainPage();
  }

  goToNextStep(): void {
    this._facade.goToNextStep();
  }

  goToPreviousStep(): void {
    this._facade.goToPreviousStep();
  }

  goToStepNumber(stepNumber: number): void {
    this._facade.goToStepNumber(stepNumber);
  }

  goToNextBatiment(): void {
    this._facade.goToNextBatiment();
  }

  setMapPosition(coordinates: [number, number]): void {
    this.mapPosition.set(coordinates);
  }
}
