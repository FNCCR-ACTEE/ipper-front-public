import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ArmoireRattachementComponent } from '@shared/components/pdl/armoire-rattachement/armoire-rattachement.component';
import { EditPdlArmoireFacade } from '../edit-pdl-armoire.facade';

@Component({
  selector: 'ipper-edit-pdl-armoire',
  imports: [ArmoireRattachementComponent],
  templateUrl: './edit-pdl-armoire.component.html',
  styleUrl: './edit-pdl-armoire.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditPdlArmoireComponent {
  private readonly _facade = inject(EditPdlArmoireFacade);

  protected readonly pdl = this._facade.pdl;
  protected readonly typeEnergieInfo = this._facade.typeEnergieInfo;
  protected readonly pdlName = this._facade.pdlName;
  protected readonly pdlIdentifier = this._facade.pdlIdentifier;
  protected readonly armoireForm = this._facade.armoireForm;
  protected readonly adresseSuggestions = this._facade.adresseSuggestions;

  protected searchAdresse(text: string): void {
    this._facade.searchAdresse(text);
  }
}
