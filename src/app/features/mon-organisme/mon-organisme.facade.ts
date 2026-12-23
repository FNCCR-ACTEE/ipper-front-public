import { inject, Injectable } from '@angular/core';
import { IpperRoutes, NavigationService } from '@core/navigation/navigation.service';
import { InviterColleguesFacade } from '@features/inviter-collegues/inviter-collegues.facade';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';
import { MonOrganismeStore } from './mon-organisme.store';

@Injectable()
export class MonOrganismeFacade {
  private readonly _store = inject(MonOrganismeStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _proposerAdministrateur = inject(ProposerAdministrateurFacade);
  private readonly _inviterCollegues = inject(InviterColleguesFacade);

  public readonly organismeName = this._store.organismeName;
  public readonly organismeInitials = this._store.organismeInitials;
  public readonly organismeColor = this._store.organismeColor;
  public readonly organismeType = this._store.organismeType;
  public readonly siren = this._store.siren;
  public readonly administratorsTitle = this._store.administratorsTitle;
  public readonly administratorNames = this._store.administratorNames;
  public readonly hasNoAdministrator = this._store.hasNoAdministrator;
  public readonly hasTeam = this._store.hasTeam;
  public readonly teamLoadFailed = this._store.teamLoadFailed;
  public readonly canManageTeam = this._store.canManageTeam;
  public readonly teamMembers = this._store.teamMembers;
  public readonly teamSummary = this._store.teamSummary;

  public proposeAdmin(): void {
    void this._proposerAdministrateur.open();
  }

  public inviteColleagues(): void {
    void this._inviterCollegues.open();
  }

  public manageTeam(): void {
    this._navigation.goTo(IpperRoutes.GESTION_EQUIPE);
  }
}
