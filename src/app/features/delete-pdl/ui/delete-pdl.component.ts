import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeletePdlFacade } from '../delete-pdl.facade';
import { DeletePdlConfirmationComponent } from './delete-pdl-confirmation/delete-pdl-confirmation.component';
import { DeletePdlReasonComponent } from './delete-pdl-reason/delete-pdl-reason.component';

@Component({
  selector: 'ipper-delete-pdl',
  imports: [DeletePdlReasonComponent, DeletePdlConfirmationComponent],
  templateUrl: './delete-pdl.component.html',
  styleUrl: './delete-pdl.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeletePdlComponent {
  private readonly _facade = inject(DeletePdlFacade);
  protected readonly currentStep = this._facade.currentStep;
}
