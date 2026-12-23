import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { ConsommationEauPdlFacade } from '../consommation-eau-pdl.facade';
import { ComparaisonEauComponent } from './comparaison-eau/comparaison-eau.component';
import { HistoriqueEauComponent } from './historique-eau/historique-eau.component';

@Component({
  selector: 'ipper-consommation-eau-pdl',
  imports: [ComparaisonEauComponent, HistoriqueEauComponent],
  templateUrl: './consommation-eau-pdl.component.html',
  styleUrl: './consommation-eau-pdl.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationEauPdlComponent {
  private readonly _facade = inject(ConsommationEauPdlFacade);

  constructor() {
    inject(DestroyRef).onDestroy(() => this._facade.leaveEditMode());
  }
}
