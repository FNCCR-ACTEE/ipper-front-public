import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CollectivitesAdherentesFacade } from '@features/collectivites-adherentes/collectivites-adherentes.facade';
import { CollectivitesAdherentesStore } from '@features/collectivites-adherentes/collectivites-adherentes.store';
import { BlocCollectivitesAdherentesComponent } from '@features/collectivites-adherentes/ui/bloc-collectivites-adherentes/bloc-collectivites-adherentes.component';
import { MonOrganismeComponent } from '@features/mon-organisme/ui/mon-organisme.component';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';

@Component({
  selector: 'ipper-mon-organisme-page',
  imports: [MonOrganismeComponent, BlocCollectivitesAdherentesComponent],
  templateUrl: './mon-organisme.page.html',
  styleUrl: './mon-organisme.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    ProposerAdministrateurFacade,
    CollectivitesAdherentesFacade,
    CollectivitesAdherentesStore,
  ],
})
export class MonOrganismePage {}
