import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { MapComponent } from '@shared/components/map/map.component';
import { HeaderTunnelComponent } from '@shared/components/tunnel/header-tunnel.component';
import { TunnelStepperComponent } from '@shared/components/tunnel-stepper/tunnel-stepper.component';
import { DefinitionBatimentsComponent } from '@shared/components/site/definition-batiments/definition-batiments.component';
import { MapBatimentsComponent } from '@shared/components/site/map-batiments/map-batiments.component';
import { FormulaireBatimentsComponent } from '@shared/components/site/formulaire-batiments/formulaire-batiments.component';
import { SiteFormSchema } from '@domains/sites/site-creation.schema';
import { BatimentFormSchema } from '@domains/batiment/batiment.schema';
import { ReconfigurationBatimentFacade } from '../reconfiguration-batiment.facade';
import { ReconfigurationBatimentStore } from '../reconfiguration-batiment.store';
import { RECONFIGURATION_BATIMENT_STEPS } from '../reconfiguration-batiment-steps.constants';
import { ReconfigurationBatimentFormService } from '../reconfiguration-batiment.form';
import { ReconfigurationSuccessComponent } from './reconfiguration-success/reconfiguration-success.component';
import { ReconfigurationRecapComponent } from './reconfiguration-recap/reconfiguration-recap.component';

@Component({
  selector: 'ipper-reconfiguration-batiment',
  imports: [
    HeaderTunnelComponent,
    TunnelStepperComponent,
    DefinitionBatimentsComponent,
    MapBatimentsComponent,
    MapComponent,
    FormulaireBatimentsComponent,
    ReconfigurationSuccessComponent,
    ReconfigurationRecapComponent,
    ButtonDirective,
    IconComponent,
    InfoboxComponent,
  ],
  providers: [
    ReconfigurationBatimentStore,
    ReconfigurationBatimentFacade,
    ReconfigurationBatimentFormService,
    SiteFormSchema,
    BatimentFormSchema,
  ],
  templateUrl: './reconfiguration-batiment.component.html',
  styleUrl: './reconfiguration-batiment.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReconfigurationBatimentComponent {
  public readonly siteId = input.required<string>();

  private readonly _facade = inject(ReconfigurationBatimentFacade);

  protected readonly steps = RECONFIGURATION_BATIMENT_STEPS;
  protected readonly step = this._facade.step;
  protected readonly totalSteps = this._facade.totalSteps;
  protected readonly isSuccess = this._facade.isSuccess;
  protected readonly isStepValid = this._facade.isStepValid;
  protected readonly isSaving = this._facade.isSaving;
  protected readonly siteLoaded = this._facade.siteLoaded;
  protected readonly isLoaded = this._facade.isLoaded;

  protected readonly hoveredRnb = this._facade.hoveredRnb;
  protected readonly selectedRnb = this._facade.selectedRnb;
  protected readonly selectedBatiment = this._facade.selectedBatiment;
  protected readonly buildingColors = this._facade.buildingColors;
  protected readonly modifiedBatimentIds = this._facade.modifiedBatimentIds;
  protected readonly batimentIdsWithPdl = this._facade.batimentIdsWithPdl;
  protected readonly newBatimentIds = this._facade.newBatimentIds;
  protected readonly batiments = this._facade.batiments;
  protected readonly batimentsField = this._facade.form.batiments;
  protected readonly rnbFeatures = this._facade.rnbFeatures;
  protected readonly rnbFeatureList = this._facade.rnbFeatureList;
  protected readonly batimentFeatureList = this._facade.batimentFeatureList;
  protected readonly siteFeatureList = this._facade.siteFeatureList;
  protected readonly finalBatiments = this._facade.finalBatiments;
  protected readonly finalSite = this._facade.finalSite;
  protected readonly finalBatimentsIds = this._facade.finalBatimentsIds;
  protected readonly siteName = this._facade.siteName;
  protected readonly siteAdress = this._facade.siteAdress;
  protected readonly adressesForRnb = this._facade.adressesForRnb;
  protected readonly batimentAdresseOptions = this._facade.batimentAdresseOptions;
  protected readonly batimentImportAdresse = this._facade.batimentImportAdresse;
  protected readonly batimentAdresseSuggestionsEmpty =
    this._facade.batimentAdresseSuggestionsEmpty;
  protected readonly canGoToNextBatiment = this._facade.canGoToNextBatiment;

  constructor() {
    effect(() => {
      const siteId = this.siteId();
      untracked(() => this._facade.selectSite(siteId));
    });

    effect(() => {
      if (this.siteLoaded()) {
        untracked(() => this._facade.load());
      }
    });
  }

  protected openRNBTutorial(): void {
    this._facade.openTuto(true);
  }

  protected leave(): void {
    this._facade.leave();
  }

  protected setHoveredRnb(rnbId: string | null): void {
    this._facade.setHoveredRnb(rnbId);
  }

  protected setSelectedRnb(rnbId: string | null): void {
    this._facade.setSelectedRnb(rnbId);
  }

  protected setSelectedBatiment(batimentId: string | null): void {
    this._facade.setSelectedBatiment(batimentId);
  }

  protected moveRnb(event: { rnbId: string; layerKey: string }): void {
    this._facade.moveRnb(event.rnbId, event.layerKey);
  }

  protected createBatimentFromRnb(rnbId: string): void {
    this._facade.createBatimentFromRnb(rnbId);
  }

  protected resetRepartition(): void {
    this._facade.resetRepartition();
  }

  protected goToNextStep(): Promise<void> {
    return this._facade.goToNextStep();
  }

  protected goToNextBatiment(): void {
    this._facade.goToNextBatiment();
  }

  protected goToPreviousStep(): void {
    this._facade.goToPreviousStep();
  }

  protected goToStep(step: number): void {
    this._facade.goToStep(step);
  }
}
