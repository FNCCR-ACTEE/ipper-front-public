import { inject, Injectable } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import { AdminPropositionsStore } from '@domains/admin-propositions/admin-propositions.store';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';
import { OpStore } from '@domains/op/op.store';
import { ContactFacade } from '@features/contact/contact.facade';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';
import { NotificationService } from '@shared/components/notification/notification.service';
import { CollectivitesAdherentesStore } from './collectivites-adherentes.store';
import {
  adminsNotifiedToast,
  NOTIFY_ADMINS_ERROR_LABEL,
} from './collectivites-adherentes.texts';

@Injectable()
export class CollectivitesAdherentesFacade {
  private readonly _store = inject(CollectivitesAdherentesStore);
  private readonly _declarationsStore = inject(DeclarationsPerimetreStore);
  private readonly _opStore = inject(OpStore);
  private readonly _navigation = inject(NavigationService);
  private readonly _contact = inject(ContactFacade);
  private readonly _notification = inject(NotificationService);
  private readonly _adminPropositionsStore = inject(AdminPropositionsStore);
  private readonly _proposerAdministrateur = inject(ProposerAdministrateurFacade);

  public readonly scenario = this._store.scenario;
  public readonly isUndeclared = this._store.isUndeclared;
  public readonly isDeclared = this._store.isDeclared;
  public readonly canEditList = this._store.canEditList;
  public readonly collectivites = this._store.collectivites;
  public readonly lastUpdateDate = this._store.lastUpdateDate;
  public readonly lastUpdateAuthor = this._store.lastUpdateAuthor;
  public readonly organisme = this._store.organisme;
  public readonly adminCount = this._store.adminCount;
  public readonly otherUsersCount = this._store.otherUsersCount;
  public readonly collectivitesCount = this._store.collectivitesCount;
  public readonly invitations = this._store.invitations;
  public readonly isNotifying = this._store.isNotifying;

  public trackInvitations(): void {
    this._adminPropositionsStore.track();
  }

  public refresh(): void {
    this._declarationsStore.reloadStatut();
  }

  public openDeclaration(): void {
    this._navigation.navigate(['configuration-perimetre']);
  }

  public async notifyAdmins(): Promise<void> {
    const opId = this._opStore.selectedOpId();
    if (!opId) {
      return;
    }

    const organisme = this.organisme();
    const result = await this._declarationsStore.notifyAdmins(opId);
    if (result.status === 'success') {
      this._notification.success(adminsNotifiedToast(organisme, result.value.total));
    } else if (result.status === 'error') {
      this._notification.error({ description: NOTIFY_ADMINS_ERROR_LABEL });
    }
  }

  public proposeAdmin(): void {
    void this._proposerAdministrateur.open();
  }

  public contactSupport(): void {
    window.open(this._contact.getSupportFormUrl(), '_blank');
  }
}
