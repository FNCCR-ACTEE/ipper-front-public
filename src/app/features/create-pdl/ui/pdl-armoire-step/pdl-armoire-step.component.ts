import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ArmoireRattachementComponent } from '@shared/components/pdl/armoire-rattachement/armoire-rattachement.component';
import { CreatePdlFacade } from '../../create-pdl.facade';

@Component({
  selector: 'ipper-pdl-armoire-step',
  imports: [ArmoireRattachementComponent],
  templateUrl: './pdl-armoire-step.component.html',
  styleUrl: './pdl-armoire-step.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlArmoireStepComponent {
  private readonly _facade = inject(CreatePdlFacade);

  protected readonly armoireForm = this._facade.armoireForm;
  protected readonly adresseSuggestions = this._facade.armoireAdresseSuggestions;
  protected readonly typeEnergieInfo = this._facade.typeEnergieSelectedInfo;
  protected readonly pdlIdentifier = this._facade.pdlIdentifier;
  protected readonly pdlName = this._facade.pdlName;

  protected searchAdresse(text: string): void {
    this._facade.searchArmoireAdresse(text);
  }
}
