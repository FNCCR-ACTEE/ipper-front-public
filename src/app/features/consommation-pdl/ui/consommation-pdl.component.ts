import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { ConsommationEauPdlComponent } from '@features/consommation-eau-pdl/ui/consommation-eau-pdl.component';
import { ComparaisonConsommationCardComponent } from './comparaison-consommation-card/comparaison-consommation-card.component';
import { ConsommationPdlEmptyStateComponent } from './consommation-pdl-empty-state/consommation-pdl-empty-state.component';
import { HistoriqueConsommationComponent } from './historique-consommation/historique-consommation.component';
import { HistoriqueLivraisonComponent } from './historique-livraison/historique-livraison.component';

@Component({
  selector: 'ipper-consommation-pdl',
  imports: [
    ComparaisonConsommationCardComponent,
    ConsommationEauPdlComponent,
    ConsommationPdlEmptyStateComponent,
    HistoriqueConsommationComponent,
    HistoriqueLivraisonComponent,
    SpinnerComponent,
  ],
  templateUrl: './consommation-pdl.component.html',
  styleUrl: './consommation-pdl.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationPdlComponent {
  private readonly _facade = inject(ConsommationPdlFacade);

  public readonly openConsumption = input<string | undefined>(undefined);

  protected readonly isLivraison = this._facade.isLivraison;
  protected readonly isWaterMeter = this._facade.isWaterMeter;
  protected readonly selectedPdl = this._facade.selectedPdl;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly totalCount = this._facade.totalCount;
  protected readonly hasEmptyHistory = this._facade.hasEmptyHistory;

  constructor() {
    effect(() => this._facade.openPendingCreation(this.openConsumption()));
    inject(DestroyRef).onDestroy(() => this._facade.resetConsommationFilters());
  }
}
