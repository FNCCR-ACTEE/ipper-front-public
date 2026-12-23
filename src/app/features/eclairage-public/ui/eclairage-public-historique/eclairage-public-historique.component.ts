import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { Component, inject } from '@angular/core';
import { EclairagePublicHistoriqueAnneeComponent } from '@features/eclairage-public/ui/eclairage-public-historique/eclairage-public-historique-annee/eclairage-public-historique-annee.component';
import { EclairagePublicFacade } from '@features/eclairage-public/eclairage-public.facade';

@Component({
  selector: 'ipper-eclairage-public-historique',
  imports: [IconComponent, EclairagePublicHistoriqueAnneeComponent],
  templateUrl: './eclairage-public-historique.component.html',
  styleUrl: './eclairage-public-historique.component.less',
})
export class EclairagePublicHistoriqueComponent {
  private _facade = inject(EclairagePublicFacade);
  protected readonly consommationsPerYearList = this._facade.consommationsPerYearList;
  protected readonly hasNoConsommations = this._facade.hasNoConsommations;
}
