import { ChangeDetectionStrategy, Component } from '@angular/core';
import { InviterColleguesFacade } from '@features/inviter-collegues/inviter-collegues.facade';
import { MonOrganismeFacade } from '../mon-organisme.facade';
import { MonOrganismeStore } from '../mon-organisme.store';
import { EquipeCardComponent } from './equipe-card/equipe-card.component';
import { InformationsGeneralesCardComponent } from './informations-generales-card/informations-generales-card.component';
import { OrganismeHeaderComponent } from './organisme-header/organisme-header.component';

@Component({
  selector: 'ipper-mon-organisme',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [MonOrganismeStore, MonOrganismeFacade, InviterColleguesFacade],
  imports: [
    OrganismeHeaderComponent,
    InformationsGeneralesCardComponent,
    EquipeCardComponent,
  ],
  templateUrl: './mon-organisme.component.html',
  styleUrl: './mon-organisme.component.less',
})
export class MonOrganismeComponent {}
