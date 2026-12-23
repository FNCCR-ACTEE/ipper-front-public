import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeletePdlFacade } from '@features/delete-pdl/delete-pdl.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import {
  PreviousButtonDirective,
  NextButtonDirective,
} from '@shared/components/tunnel/footer-tunnel.directive';

@Component({
  selector: 'ipper-delete-pdl-footer',
  imports: [PreviousButtonDirective, NextButtonDirective, ButtonDirective],
  templateUrl: './delete-pdl-footer.component.html',
  styleUrl: './delete-pdl-footer.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeletePdlFooterComponent {
  private readonly _facade = inject(DeletePdlFacade);
  protected readonly isStepActive = this._facade.isStepActive;
  protected readonly currentStep = this._facade.currentStep;
  protected readonly isLastStep = this._facade.isLastStep;

  protected leaveTunnel(): void {
    this._facade.leaveTunnel();
  }

  protected goToNextStep(): void {
    this._facade.goToNextStep();
  }

  protected goToPreviousStep(): void {
    this._facade.goToPreviousStep();
  }

  protected deletePdl(): void {
    this._facade.deletePdl();
  }
}
