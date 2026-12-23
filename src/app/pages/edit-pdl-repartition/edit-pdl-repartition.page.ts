import { afterNextRender, Component, inject, input } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { PdlRepartitionValidationMessagesComponent } from '@shared/components/pdl-repartition-validation-messages/pdl-repartition-validation-messages.component';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { EditPdlRepartitionFacade } from '@features/pdl-edit-repartition/edit-pdl-repartition.facade';
import { EditPdlRepartitionStore } from '@features/pdl-edit-repartition/edit-pdl-repartition.store';
import { PdlEditRepartitionComponent } from '@features/pdl-edit-repartition/ui/pdl-edit-repartition.component';
import { PdlRepartitionFacade } from '@features/pdl-repartition/pdl-repartition.facade';
import { PdlRepartitionStore } from '@features/pdl-repartition/pdl-repartition.store';
import { PdlSelectSiteComponent } from '@features/pdl-select-site/ui/pdl-select-site/pdl-select-site.component';
import { PdlSelectSiteFacade } from '@features/pdl-select-site/pdl-select-site.facade';
import { PdlSelectSiteStore } from '@features/pdl-select-site/pdl-select-site.store';
import { TunnelModalComponent } from '@shared/components/tunnel-modal/tunnel-modal.component';
import { TunnelModalHeaderComponent } from '@shared/components/tunnel-modal/tunnel-modal-header.component';
import { FooterTunnelDirective } from '@shared/components/tunnel/footer-tunnel.directive';

@Component({
  selector: 'ipper-edit-pdl-repartition',
  imports: [
    ButtonDirective,
    IconComponent,
    PdlEditRepartitionComponent,
    PdlSelectSiteComponent,
    PdlRepartitionValidationMessagesComponent,
    TunnelModalComponent,
    TunnelModalHeaderComponent,
    FooterTunnelDirective,
  ],
  templateUrl: './edit-pdl-repartition.page.html',
  styleUrl: './edit-pdl-repartition.page.less',
  providers: [
    PdlSignalFormService,
    EditPdlRepartitionStore,
    EditPdlRepartitionFacade,
    PdlRepartitionFacade,
    PdlRepartitionStore,
    PdlSelectSiteFacade,
    PdlSelectSiteStore,
  ],
})
export class EditPdlRepartitionPage {
  private readonly _facade = inject(EditPdlRepartitionFacade);

  readonly pdlId = input.required<string>();

  protected readonly view = this._facade.view;
  protected readonly repartitionType = this._facade.repartitionType;
  protected readonly totalPercentage = this._facade.totalPercentage;
  protected readonly missedPercentage = this._facade.missedPercentage;
  protected readonly isRepartitionValid = this._facade.isRepartitionValid;

  constructor() {
    afterNextRender({
      earlyRead: () => {
        this._facade.init(this.pdlId());
      },
    });
  }

  protected quitWithoutSaving(): void {
    this._facade.quitWithoutSaving();
  }

  protected cancel(): void {
    this._facade.quitWithoutSaving();
  }

  protected backToRepartition(): void {
    this._facade.backToRepartition();
  }

  protected confirmSiteSelection(): void {
    this._facade.backToRepartition();
  }

  protected saveRepartition(): void {
    void this._facade.saveRepartition();
  }
}
