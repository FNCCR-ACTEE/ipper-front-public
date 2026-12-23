import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PdlRepartitionComponent } from '@features/pdl-repartition/ui/pdl-repartition.component';
import { CreatePdlRepartitionFacade } from '../create-pdl-repartition.facade';

@Component({
  selector: 'ipper-pdl-create-repartition',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PdlRepartitionComponent],
  templateUrl: './pdl-create-repartition.component.html',
})
export class PdlCreateRepartitionComponent {
  private readonly _facade = inject(CreatePdlRepartitionFacade);

  protected goToSiteSelection(): void {
    this._facade.goToSiteSelection();
  }

  protected onRepartitionTypeChange(type: 'site' | 'batiment'): void {
    this._facade.switchRepartitionType(type);
  }
}
