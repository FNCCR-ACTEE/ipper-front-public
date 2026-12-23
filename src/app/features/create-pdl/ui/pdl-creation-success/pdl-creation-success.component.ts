import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { BandeauConsentementComponent } from '@features/bandeau-consentement/ui/bandeau-consentement.component';
import { PdlEnergySummaryComponent } from '@shared/components/pdl/pdl-energy-summary/pdl-energy-summary.component';
import { CreatePdlFacade } from '../../create-pdl.facade';

@Component({
  selector: 'ipper-pdl-creation-success',
  imports: [
    ButtonCardComponent,
    ButtonLinkComponent,
    IconComponent,
    BandeauConsentementComponent,
    PdlEnergySummaryComponent,
    NgOptimizedImage,
    NgTemplateOutlet,
  ],
  templateUrl: './pdl-creation-success.component.html',
  styleUrl: './pdl-creation-success.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlCreationSuccessComponent {
  private readonly createPdlFacade = inject(CreatePdlFacade);

  protected readonly selectedSiteId = this.createPdlFacade.selectedSiteId;
  protected readonly isFromSite = this.createPdlFacade.isFromSite;
  protected readonly isEnergyEligibleForConsent =
    this.createPdlFacade.isEnergyEligibleForConsent;
  protected readonly pdlConsumptionType = this.createPdlFacade.pdlConsumptionType;
  protected readonly isEclairagePublic = this.createPdlFacade.isEclairagePublic;
  protected readonly typeEnergieInfo = this.createPdlFacade.typeEnergieSelectedInfo;
  protected readonly pdlIdentifier = this.createPdlFacade.pdlIdentifier;
  protected readonly pdlName = this.createPdlFacade.pdlName;
  protected readonly armoireName = this.createPdlFacade.armoireName;
  protected readonly isWaterMeter = this.createPdlFacade.isWaterMeter;
  protected readonly waterMeterSuccessDescription =
    this.createPdlFacade.waterMeterSuccessDescription;
  protected readonly pdlSuccessDescription = this.createPdlFacade.pdlSuccessDescription;

  backToSite() {
    this.createPdlFacade.backToSite(this.selectedSiteId() ?? '');
  }

  backToPdlListClicked() {
    this.createPdlFacade.backToPdlListClicked();
  }

  addAnotherPdlClicked(): void {
    this.createPdlFacade.resetPdlCreation(this.isFromSite());
  }

  openCreatedPdl(): void {
    this.createPdlFacade.openCreatedPdl();
  }

  addConsumption(): void {
    this.createPdlFacade.addConsumption();
  }
}
