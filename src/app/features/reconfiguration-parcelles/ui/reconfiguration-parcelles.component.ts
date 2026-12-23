import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  linkedSignal,
  untracked,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { MapComponent } from '@shared/components/map/map.component';
import { HeaderTunnelComponent } from '@shared/components/tunnel/header-tunnel.component';
import { TunnelStepperComponent } from '@shared/components/tunnel-stepper/tunnel-stepper.component';
import { DefinitionParcellesComponent } from '@shared/components/site/definition-parcelles/definition-parcelles.component';
import { IdentificationSiteComponent } from '@shared/components/site/identification-site/identification-site.component';
import { MapParcellesComponent } from '@shared/components/site/map-parcelles/map-parcelles.component';
import { Parcelle } from '@domains/sites/site-creation.models';
import { ReconfigurationParcellesFacade } from '../reconfiguration-parcelles.facade';
import { RECONFIGURATION_PARCELLES_STEPS } from '../reconfiguration-parcelles-steps.constants';
import { ReconfigurationParcellesSuccessComponent } from './reconfiguration-parcelles-success/reconfiguration-parcelles-success.component';
import { ReconfigurationParcellesRecapComponent } from './reconfiguration-parcelles-recap/reconfiguration-parcelles-recap.component';

@Component({
  selector: 'ipper-reconfiguration-parcelles',
  imports: [
    HeaderTunnelComponent,
    TunnelStepperComponent,
    DefinitionParcellesComponent,
    IdentificationSiteComponent,
    MapParcellesComponent,
    MapComponent,
    ReconfigurationParcellesSuccessComponent,
    ReconfigurationParcellesRecapComponent,
    ButtonDirective,
    IconComponent,
    InfoboxComponent,
  ],
  templateUrl: './reconfiguration-parcelles.component.html',
  styleUrl: './reconfiguration-parcelles.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReconfigurationParcellesComponent {
  public readonly siteId = input.required<string>();

  private readonly _facade = inject(ReconfigurationParcellesFacade);

  protected readonly steps = RECONFIGURATION_PARCELLES_STEPS;
  protected readonly step = this._facade.step;
  protected readonly totalSteps = this._facade.totalSteps;
  protected readonly isLoaded = this._facade.isLoaded;
  protected readonly isSuccess = this._facade.isSuccess;
  protected readonly isStepValid = this._facade.isStepValid;
  protected readonly isSaving = this._facade.isSaving;
  protected readonly form = this._facade.form;
  protected readonly parcelles = this._facade.parcelles;
  protected readonly initialParcelles = this._facade.initialParcelles;
  protected readonly siteFeatureList = this._facade.siteFeatureList;
  protected readonly initialAdresse = this._facade.initialAdresse;
  protected readonly rnbFeatures = this._facade.rnbFeatures;
  protected readonly pendingParcelles = this._facade.pendingParcelles;
  protected readonly adresseOptions = this._facade.adresseOptions;
  protected readonly adresseSuggestionsEmpty = this._facade.adresseSuggestionsEmpty;
  protected readonly adresseUpdateRequired = this._facade.adresseUpdateRequired;
  protected readonly finalSite = this._facade.finalSite;
  protected readonly finalBatiments = this._facade.finalBatiments;
  protected readonly finalBatimentsIds = this._facade.finalBatimentsIds;
  protected readonly mapPosition = linkedSignal(() => this._facade.initialMapCenter());

  constructor() {
    effect(() => {
      const siteId = this.siteId();
      untracked(() => this._facade.selectSite(siteId));
    });

    effect(() => {
      if (this._facade.siteLoaded()) {
        untracked(() => this._facade.load());
      }
    });
  }

  protected setMapPosition(coordinates: [number, number]): void {
    this.mapPosition.set(coordinates);
  }

  protected addParcelle(parcelle: Parcelle): void {
    this._facade.addParcelle(parcelle);
  }

  protected removeParcelle(reference: string): Promise<void> {
    return this._facade.removeParcelle(reference);
  }

  protected restoreParcelle(reference: string): void {
    this._facade.restoreParcelle(reference);
  }

  protected resolveParcelles(resolved: Parcelle[]): void {
    this._facade.resolveParcelles(resolved);
  }

  protected goToNextStep(): Promise<void> {
    return this._facade.goToNextStep();
  }

  protected goToPreviousStep(): void {
    this._facade.goToPreviousStep();
  }

  protected goToStep(step: number): void {
    this._facade.goToStep(step);
  }

  protected leave(): void {
    this._facade.leave();
  }
}
