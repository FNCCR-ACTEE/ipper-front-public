import { Clipboard } from '@angular/cdk/clipboard';
import { inject, Injectable } from '@angular/core';
import { NotificationService } from '@shared/components/notification/notification.service';
import {
  verifierErrorNotification,
  verifierSuccessNotification,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.utils';
import { AdminVerificationsPerimetreStore } from '@domains/admin/declarations-op-enfants/verifications-perimetre.store';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  CSV_MIME_TYPE,
  downloadTextFile,
  toCsv,
  toTsv,
} from '@shared/tools/export.utils';
import {
  PERIMETRE_COPIE_ERROR_LABEL,
  PERIMETRE_COPIE_LABEL,
  PERIMETRE_KINDS,
  PerimetreKind,
  VerificationEnfantView,
} from './verification-perimetre-detail.model';
import { VerificationPerimetreDetailStore } from './verification-perimetre-detail.store';
import {
  buildPerimetreFileName,
  perimetreToRows,
} from './verification-perimetre-detail.utils';

@Injectable()
export class VerificationPerimetreDetailFacade {
  private readonly _store = inject(VerificationPerimetreDetailStore);
  private readonly _verificationsStore = inject(AdminVerificationsPerimetreStore);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _notification = inject(NotificationService);
  private readonly _clipboard = inject(Clipboard);

  public readonly detail = this._store.detail;
  public readonly isLoading = this._store.isLoading;
  public readonly hasError = this._store.hasError;
  public readonly isVerifying = this._store.isVerifying;
  public readonly opNom = this._store.opNom;
  public readonly statut = this._store.statut;
  public readonly isAVerifier = this._store.isAVerifier;
  public readonly declarant = this._store.declarant;
  public readonly sourceLabel = this._store.sourceLabel;
  public readonly enfants = this._store.enfants;
  public readonly enfantsActuels = this._store.enfantsActuels;
  public readonly nbAjoutes = this._store.nbAjoutes;
  public readonly nbRetires = this._store.nbRetires;
  public readonly nbAjoutesLabel = this._store.nbAjoutesLabel;
  public readonly nbRetiresLabel = this._store.nbRetiresLabel;
  public readonly canVerify = this._authStore.canWriteAdministration;

  public setDeclarationId(declarationId: string): void {
    this._verificationsStore.selectDeclaration(declarationId);
  }

  public async verifier(): Promise<void> {
    const detail = this.detail();
    if (!detail) {
      return;
    }
    const result = await this._verificationsStore.verifier(detail.id);
    if (result.status === 'success') {
      this._notification.success(verifierSuccessNotification(this.opNom()));
    } else if (result.status === 'error') {
      this._notification.error(verifierErrorNotification(result.error));
    }
  }

  public copyPerimetre(kind: PerimetreKind): void {
    const copied = this._clipboard.copy(toTsv(perimetreToRows(this.enfantsOf(kind))));
    if (copied) {
      this._notification.success({ label: PERIMETRE_COPIE_LABEL });
    } else {
      this._notification.error({ label: PERIMETRE_COPIE_ERROR_LABEL });
    }
  }

  public exportPerimetreCsv(kind: PerimetreKind): void {
    const detail = this.detail();
    if (!detail) {
      return;
    }
    downloadTextFile(
      toCsv(perimetreToRows(this.enfantsOf(kind))),
      buildPerimetreFileName(kind, detail.opId),
      CSV_MIME_TYPE,
    );
  }

  public enfantsOf(kind: PerimetreKind): VerificationEnfantView[] {
    return kind === PERIMETRE_KINDS.CONFIRME ? this.enfants() : this.enfantsActuels();
  }
}
