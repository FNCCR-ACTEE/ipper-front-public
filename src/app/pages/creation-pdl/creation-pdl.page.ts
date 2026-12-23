import { afterNextRender, Component, inject, input } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { PdlRepartitionValidationMessagesComponent } from '@shared/components/pdl-repartition-validation-messages/pdl-repartition-validation-messages.component';
import { TunnelModalComponent } from '@shared/components/tunnel-modal/tunnel-modal.component';
import { TunnelModalHeaderComponent } from '@shared/components/tunnel-modal/tunnel-modal-header.component';
import { TunnelStepperComponent } from '@shared/components/tunnel-stepper/tunnel-stepper.component';
import { FooterTunnelDirective } from '@shared/components/tunnel/footer-tunnel.directive';
import { NavigationService } from '@core/navigation/navigation.service';
import { AbandonTrackable } from '@core/analytics/track-abandon';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { PdlCreateRepartitionComponent } from '@features/pdl-create-repartition/ui/pdl-create-repartition.component';
import { CreatePdlRepartitionFacade } from '@features/pdl-create-repartition/create-pdl-repartition.facade';
import { PdlRepartitionFacade } from '@features/pdl-repartition/pdl-repartition.facade';
import { PdlRepartitionStore } from '@features/pdl-repartition/pdl-repartition.store';
import { BandeauConsentementFacade } from '@features/bandeau-consentement/bandeau-consentement.facade';
import { BandeauConsentementStore } from '@features/bandeau-consentement/bandeau-consentement.store';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';
import { PdlEnergySummaryComponent } from '@shared/components/pdl/pdl-energy-summary/pdl-energy-summary.component';
import { ConsommationEauSaisieFormService } from '@domains/consommations-eau/form/consommation-eau-saisie.service';
import { SaisieConsommationEauFacade } from '@features/saisie-consommation-eau/saisie-consommation-eau.facade';
import { SaisieConsommationEauStore } from '@features/saisie-consommation-eau/saisie-consommation-eau.store';
import { SelectTypeEnergieComponent } from '../../features/create-pdl/ui/select-type-energie/select-type-energie.component';
import { PdlStepFormComponent } from '../../features/create-pdl/ui/pdl-step-form/pdl-step-form.component';
import { SelectTypeRattachementComponent } from '../../features/create-pdl/ui/select-type-rattachement/select-type-rattachement.component';
import { PdlArmoireStepComponent } from '../../features/create-pdl/ui/pdl-armoire-step/pdl-armoire-step.component';
import { CreatePdlFacade } from '../../features/create-pdl/create-pdl.facade';
import { CreatePdlStore } from '../../features/create-pdl/create-pdl.store';
import { PdlIdentifierCheckFormService } from '../../features/create-pdl/services/pdl-identifier-check-form.service';
import { PdlCreationSuccessComponent } from '../../features/create-pdl/ui/pdl-creation-success/pdl-creation-success.component';
import { PdlSelectSiteComponent } from '../../features/pdl-select-site/ui/pdl-select-site/pdl-select-site.component';
import { PdlSelectSiteFacade } from '../../features/pdl-select-site/pdl-select-site.facade';
import { PdlSelectSiteStore } from '../../features/pdl-select-site/pdl-select-site.store';

@Component({
  selector: 'ipper-creation-pdl',
  imports: [
    TunnelModalComponent,
    TunnelModalHeaderComponent,
    TunnelStepperComponent,
    FooterTunnelDirective,
    SelectTypeEnergieComponent,
    SelectTypeRattachementComponent,
    PdlStepFormComponent,
    PdlArmoireStepComponent,
    ButtonDirective,
    PdlSelectSiteComponent,
    PdlCreationSuccessComponent,
    IconComponent,
    PdlCreateRepartitionComponent,
    PdlRepartitionValidationMessagesComponent,
    PdlEnergySummaryComponent,
  ],
  templateUrl: './creation-pdl.page.html',
  styleUrl: './creation-pdl.page.less',
  providers: [
    PdlSignalFormService,
    PdlIdentifierCheckFormService,
    CreatePdlStore,
    CreatePdlFacade,
    PdlSelectSiteFacade,
    PdlSelectSiteStore,
    PdlRepartitionFacade,
    PdlRepartitionStore,
    CreatePdlRepartitionFacade,
    BandeauConsentementFacade,
    BandeauConsentementStore,
    ProposerAdministrateurFacade,
    SaisieConsommationEauFacade,
    SaisieConsommationEauStore,
    ConsommationEauSaisieFormService,
  ],
})
export class CreationPdlPage implements AbandonTrackable {
  private readonly _navigationService = inject(NavigationService);
  private readonly _createPdlFacade = inject(CreatePdlFacade);

  readonly selectedSiteId = input<string>();
  readonly typeEnergie = input<string>();
  protected readonly totalPercentage = this._createPdlFacade.totalPercentage;
  protected readonly repartitionType = this._createPdlFacade.repartitionType;
  protected readonly missedPercentage = this._createPdlFacade.missedPercentage;

  constructor() {
    afterNextRender({
      write: () => {
        const selectedSite = this.selectedSiteId();
        if (selectedSite) {
          this._createPdlFacade.setFromSiteId(selectedSite);
        }
        const typeEnergie = this.typeEnergie();
        if (typeEnergie) {
          this._createPdlFacade.setTypeEnergieSelected(typeEnergie);
        }
      },
    });
  }

  protected readonly currentStep = this._createPdlFacade.currentStep;
  protected readonly isSuccess = this._createPdlFacade.isSuccess;
  protected readonly steps = this._createPdlFacade.steps;
  protected readonly isCurrentStepValid = this._createPdlFacade.isCurrentStepValid;
  protected readonly isRattachementChoiceShown =
    this._createPdlFacade.isRattachementChoiceShown;
  protected readonly isEclairagePublic = this._createPdlFacade.isEclairagePublic;
  protected readonly typeEnergieInfo = this._createPdlFacade.typeEnergieSelectedInfo;
  protected readonly pdlIdentifier = this._createPdlFacade.pdlIdentifier;
  protected readonly pdlName = this._createPdlFacade.pdlName;

  public isAbandoned(): boolean {
    return this._createPdlFacade.isAbandoned();
  }

  public goBack(): void {
    this._navigationService.goToPreviousMainPage();
  }

  public goBackToPdl(): void {
    this._createPdlFacade.goBackToPdl();
  }

  protected goToNextStep() {
    this._createPdlFacade.goToNextStep();
  }

  protected goToPreviousStep() {
    this._createPdlFacade.goToPreviousStep();
  }

  protected goToStep(step: number): void {
    this._createPdlFacade.goToStep(step);
  }
}
