import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PdlRepartitionComponent } from '@features/pdl-repartition/ui/pdl-repartition.component';
import { EditPdlRepartitionFacade } from '../edit-pdl-repartition.facade';

@Component({
  selector: 'ipper-pdl-edit-repartition',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PdlRepartitionComponent],
  templateUrl: './pdl-edit-repartition.component.html',
})
export class PdlEditRepartitionComponent {
  private readonly _facade = inject(EditPdlRepartitionFacade);

  protected goToSiteSelection(): void {
    this._facade.goToSiteSelection();
  }

  protected onRepartitionTypeChange(type: 'site' | 'batiment'): void {
    this._facade.switchRepartitionType(type);
  }
}
