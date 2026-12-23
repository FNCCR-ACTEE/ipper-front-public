import { inject, Injectable } from '@angular/core';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SaisieConsommationEauFacade } from '@features/saisie-consommation-eau/saisie-consommation-eau.facade';

@Injectable()
export class ConsommationEauPdlUseCases {
  private readonly _pdlsStore = inject(PdlsStore);
  private readonly _saisieConsommationEau = inject(SaisieConsommationEauFacade);

  public async openCreate(): Promise<void> {
    const pdlId = this._pdlsStore.selectedPdlId();
    if (pdlId) {
      await this._saisieConsommationEau.open(pdlId);
    }
  }
}
