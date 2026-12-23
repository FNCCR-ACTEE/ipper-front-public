import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { PdlConsommationApiService } from '@domains/consommations-pdl/consommations-pdl-api.service';
import { PdlConsommationStore } from '@domains/consommations-pdl/consommations-pdl.store';
import { PdlLivraisonsApiService } from '@domains/livraisons-pdl/livraisons-pdl-api.service';
import { PdlLivraisonsStore } from '@domains/livraisons-pdl/livraisons-pdl.store';
import { ConsommationEauPdlFacade } from '@features/consommation-eau-pdl/consommation-eau-pdl.facade';
import { ConsommationEauPdlStore } from '@features/consommation-eau-pdl/consommation-eau-pdl.store';
import { ConsommationEauPdlUseCases } from '@features/consommation-eau-pdl/consommation-eau-pdl.use-cases';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { ConsommationPdlUseCases } from '@features/consommation-pdl/consommation-pdl.use-cases';
import { ConsommationPdlStore } from '@features/consommation-pdl/consommation-pdl.store';
import { PdlDetailsFacade } from '@features/identite-pdl/identite-pdl.facade';
import { PdlDetailsStore } from '@features/identite-pdl/identite-pdl.store';
import { PdlDetailsHeadingFacade } from '@features/pdl-details-heading/pdl-details-heading.facade';
import { PdlDetailsHeadingStore } from '@features/pdl-details-heading/pdl-details-heading.store';
import { PdlDetailsHeadingComponent } from '@features/pdl-details-heading/ui/pdl-details-heading.component';
import { BandeauConsentementComponent } from '@features/bandeau-consentement/ui/bandeau-consentement.component';
import { BandeauConsentementFacade } from '@features/bandeau-consentement/bandeau-consentement.facade';
import { BandeauConsentementStore } from '@features/bandeau-consentement/bandeau-consentement.store';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';
import { ConsommationEauSaisieFormService } from '@domains/consommations-eau/form/consommation-eau-saisie.service';
import { SaisieConsommationEauFacade } from '@features/saisie-consommation-eau/saisie-consommation-eau.facade';
import { SaisieConsommationEauStore } from '@features/saisie-consommation-eau/saisie-consommation-eau.store';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';

@Component({
  selector: 'ipper-pdl-details',
  imports: [
    RouterOutlet,
    PdlDetailsHeadingComponent,
    BandeauConsentementComponent,
    InfoboxComponent,
    IconComponent,
  ],
  providers: [
    BandeauConsentementFacade,
    BandeauConsentementStore,
    ProposerAdministrateurFacade,
    PdlDetailsFacade,
    PdlDetailsStore,
    PdlDetailsHeadingFacade,
    PdlDetailsHeadingStore,
    ConsommationPdlFacade,
    ConsommationPdlUseCases,
    ConsommationPdlStore,
    ConsommationEauPdlFacade,
    ConsommationEauPdlStore,
    ConsommationEauPdlUseCases,
    PdlSignalFormService,
    PdlConsommationStore,
    PdlLivraisonsStore,
    PdlConsommationApiService,
    PdlLivraisonsApiService,
    SaisieConsommationEauFacade,
    SaisieConsommationEauStore,
    ConsommationEauSaisieFormService,
  ],
  templateUrl: './pdl-details.page.html',
  styleUrl: './pdl-details.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdlDetailsPage {
  private readonly _facadePdlIdentity = inject(PdlDetailsFacade);
  public pdlId = input.required<string>();
  protected readonly isOrphan = this._facadePdlIdentity.isOrphan;

  constructor() {
    afterNextRender({
      earlyRead: () => {
        const pdlId = this.pdlId();
        this._facadePdlIdentity.setSelectedPdl(pdlId);
      },
    });
  }
}
