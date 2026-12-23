import { inject, Injectable } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import { UserRole } from '@domains/authentication/authentication.models';
import { injectModal } from '@shared/components/modal/modal.service';
import { DemandeRattachementView } from './demande-acces-detail.model';
import { DemandeAccesDetailStore } from './demande-acces-detail.store';
import {
  RefusDemandeModalComponent,
  RefusDemandeModalData,
} from './ui/refus-demande-modal/refus-demande-modal.component';

@Injectable()
export class DemandeAccesDetailFacade {
  private readonly _store = inject(DemandeAccesDetailStore);
  private readonly _notification = inject(NotificationService);
  private readonly _modal = injectModal();

  public readonly isLoading = this._store.isLoading;
  public readonly hasError = this._store.hasError;
  public readonly fullName = this._store.fullName;
  public readonly generalInfo = this._store.generalInfo;
  public readonly organisationInfo = this._store.organisationInfo;
  public readonly pendingDemandes = this._store.pendingDemandes;
  public readonly pendingCount = this._store.pendingCount;
  public readonly acceptedDemandes = this._store.acceptedDemandes;
  public readonly refusedDemandes = this._store.refusedDemandes;
  public readonly acceptedCount = this._store.acceptedCount;
  public readonly refusedCount = this._store.refusedCount;
  public readonly roleOptions = this._store.roleOptions;

  public setUserId(userId: string): void {
    this._store.setUserId(userId);
  }

  public selectRole(demandeId: string, role: UserRole): void {
    this._store.selectRole(demandeId, role);
  }

  public async acceptDemande(demande: DemandeRattachementView): Promise<void> {
    const result = await this._store.acceptDemande(demande.id);
    if (result === 'success') {
      this._notification.success({
        description: `La demande de rattachement à ${demande.collectivite} a été validée avec succès.`,
      });
      return;
    }
    if (result === 'conflict') {
      this._notification.warning({
        description: 'Le membre a déjà accès à cet organisme',
      });
      return;
    }
    if (result === 'error') {
      this._notification.error({
        description: `La demande de rattachement à ${demande.collectivite} n'a pas pu être validée.`,
      });
    }
  }

  public async refuseDemande(demande: DemandeRattachementView): Promise<void> {
    const motif = await this._modal.open<string, RefusDemandeModalData>({
      type: 'open',
      component: RefusDemandeModalComponent,
      title: 'Refuser la demande de rattachement',
      data: {
        collectivite: demande.collectivite,
        siren: demande.siren,
        email: this._store.generalInfo()?.email,
      },
    });
    if (!motif) {
      return;
    }

    const result = await this._store.refuseDemande(demande.id, motif);
    if (result === 'success') {
      this._notification.success({
        description: `La demande de rattachement à ${demande.collectivite} a été refusée avec succès.`,
      });
      return;
    }
    if (result === 'error') {
      this._notification.error({
        description: `La demande de rattachement à ${demande.collectivite} n'a pas pu être refusée.`,
      });
    }
  }
}
