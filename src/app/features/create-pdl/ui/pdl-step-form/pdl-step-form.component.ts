import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CreatePdlFacade } from '../../create-pdl.facade';
import { PdlCreationFormComponent } from '../pdl-creation-form/pdl-creation-form.component';
import { PdlIdentifierCheckFormComponent } from '../pdl-identifier-check-form/pdl-identifier-check-form.component';

@Component({
  selector: 'ipper-pdl-step-form',
  imports: [PdlCreationFormComponent, PdlIdentifierCheckFormComponent],
  templateUrl: './pdl-step-form.component.html',
  styleUrl: './pdl-step-form.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlStepFormComponent {
  private readonly facade = inject(CreatePdlFacade);

  protected readonly isWithPDLNumberVerification =
    this.facade.isWithPDLNumberVerification;
  protected readonly pdlIdentifierVerified = this.facade.pdlIdentifierVerified;
}
