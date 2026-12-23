import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { TunnelModalComponent } from '@shared/components/tunnel-modal/tunnel-modal.component';
import { TunnelModalHeaderComponent } from '@shared/components/tunnel-modal/tunnel-modal-header.component';
import { TunnelStepperComponent } from '@shared/components/tunnel-stepper/tunnel-stepper.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { FooterTunnelDirective } from '@shared/components/tunnel/footer-tunnel.directive';
import { DeleteSiteComponent } from '@features/delete-site/ui/delete-site.component';
import { DeleteSiteFacade } from '@features/delete-site/delete-site.facade';
import { DeleteSiteStore } from '@features/delete-site/delete-site.store';
import { DeleteSiteFooterComponent } from '@features/delete-site/ui/delete-site-footer/delete-site-footer.component';

@Component({
  selector: 'ipper-delete-site-page',
  imports: [
    TunnelModalComponent,
    TunnelModalHeaderComponent,
    TunnelStepperComponent,
    ButtonDirective,
    IconComponent,
    DeleteSiteComponent,
    FooterTunnelDirective,
    DeleteSiteFooterComponent,
  ],
  providers: [DeleteSiteFacade, DeleteSiteStore],
  templateUrl: './delete-site.page.html',
  styleUrl: './delete-site.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteSitePage {
  public siteId = input.required<string>();

  private readonly _facade = inject(DeleteSiteFacade);
  protected readonly currentStep = this._facade.currentStep;
  protected readonly steps = this._facade.steps;

  constructor() {
    effect(() => {
      this._facade.setSelectedSiteId(this.siteId());
    });
  }

  protected leaveTunnel(): void {
    this._facade.leaveTunnel();
  }

  protected goToStep(step: number): void {
    this._facade.goToStep(step);
  }
}
