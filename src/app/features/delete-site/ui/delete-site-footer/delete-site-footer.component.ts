import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeleteSiteFacade } from '@features/delete-site/delete-site.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import {
  PreviousButtonDirective,
  NextButtonDirective,
} from '@shared/components/tunnel/footer-tunnel.directive';

@Component({
  selector: 'ipper-delete-site-footer',
  imports: [PreviousButtonDirective, NextButtonDirective, ButtonDirective],
  templateUrl: './delete-site-footer.component.html',
  styleUrl: './delete-site-footer.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteSiteFooterComponent {
  private readonly _facade = inject(DeleteSiteFacade);
  protected readonly isStepActive = this._facade.isStepActive;
  protected readonly isLastStep = this._facade.isLastStep;

  protected leaveTunnel(): void {
    this._facade.leaveTunnel();
  }

  protected goToNextStep(): void {
    this._facade.goToNextStep();
  }

  protected deleteSite(): void {
    this._facade.deleteSite();
  }
}
