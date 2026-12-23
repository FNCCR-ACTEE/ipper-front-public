import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { PdlConsommationApiService } from '@domains/consommations-pdl/consommations-pdl-api.service';
import { PdlConsommationStore } from '@domains/consommations-pdl/consommations-pdl.store';
import { PdlLivraisonsApiService } from '@domains/livraisons-pdl/livraisons-pdl-api.service';
import { PdlLivraisonsStore } from '@domains/livraisons-pdl/livraisons-pdl.store';
import { TunnelModalComponent } from '@shared/components/tunnel-modal/tunnel-modal.component';
import { TunnelModalHeaderComponent } from '@shared/components/tunnel-modal/tunnel-modal-header.component';
import { TunnelStepperComponent } from '@shared/components/tunnel-stepper/tunnel-stepper.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { FooterTunnelDirective } from '@shared/components/tunnel/footer-tunnel.directive';
import { DeletePdlComponent } from '@features/delete-pdl/ui/delete-pdl.component';
import { DeletePdlFacade } from '@features/delete-pdl/delete-pdl.facade';
import { DeletePdlStore } from '@features/delete-pdl/delete-pdl.store';
import { DeletePdlFooterComponent } from '@features/delete-pdl/ui/delete-pdl-footer/delete-pdl-footer.component';

@Component({
  selector: 'ipper-delete-pdl-page',
  imports: [
    TunnelModalComponent,
    TunnelModalHeaderComponent,
    TunnelStepperComponent,
    ButtonDirective,
    IconComponent,
    DeletePdlComponent,
    FooterTunnelDirective,
    DeletePdlFooterComponent,
  ],
  providers: [
    DeletePdlFacade,
    DeletePdlStore,
    PdlConsommationStore,
    PdlLivraisonsStore,
    PdlConsommationApiService,
    PdlLivraisonsApiService,
  ],
  templateUrl: './delete-pdl.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeletePdlPage {
  public pdlId = input.required<string>();

  private readonly _facade = inject(DeletePdlFacade);
  protected readonly currentStep = this._facade.currentStep;
  protected readonly steps = this._facade.steps;

  constructor() {
    effect(() => {
      this._facade.setSelectedPdlId(this.pdlId());
    });
  }

  protected leaveTunnel(): void {
    this._facade.leaveTunnel();
  }

  protected goToStep(step: number): void {
    this._facade.goToStep(step);
  }
}
