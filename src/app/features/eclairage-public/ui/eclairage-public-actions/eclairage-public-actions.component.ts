import { Component, inject } from '@angular/core';
import { EclairagePublicAddConsommationComponent } from '@features/eclairage-public/ui/eclairage-public-actions/eclairage-public-add-consommation/eclairage-public-add-consommation.component';
import { EclairagePublicAllFilledComponent } from '@features/eclairage-public/ui/eclairage-public-actions/eclairage-public-all-filled/eclairage-public-all-filled.component';
import { EclairagePublicFacade } from '@features/eclairage-public/eclairage-public.facade';

@Component({
  selector: 'ipper-eclairage-public-actions',
  imports: [EclairagePublicAddConsommationComponent, EclairagePublicAllFilledComponent],
  templateUrl: './eclairage-public-actions.component.html',
  styleUrl: './eclairage-public-actions.component.less',
})
export class EclairagePublicActionsComponent {
  private readonly _facade = inject(EclairagePublicFacade);
  protected readonly isAllDataFilled = this._facade.isAllDataFilled;
}
