import { computed, inject, Injectable, signal } from '@angular/core';
import {
  ADMIN_PROPOSITION_MAX_EMAILS,
  ProposeAdminFailure,
  ProposeAdminStatus,
} from '@domains/admin-propositions/admin-propositions.models';
import { AdminPropositionsStore } from '@domains/admin-propositions/admin-propositions.store';
import { ProposeAdminUseCase } from '@domains/admin-propositions/use-cases/propose-admin.usecase';
import { OpStore } from '@domains/op/op.store';
import { injectModal } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import {
  proposeAdminErrorMessage,
  proposeAdminSuccess,
} from './proposer-administrateur.utils';
import { ProposerAdministrateurModalComponent } from './ui/proposer-administrateur-modal/proposer-administrateur-modal.component';

interface ProposerAdministrateurSession {
  readonly opId: string;
  readonly organisme: string;
}

@Injectable()
export class ProposerAdministrateurFacade {
  private readonly _opStore = inject(OpStore);
  private readonly _adminPropositionsStore = inject(AdminPropositionsStore);
  private readonly _proposeAdmin = inject(ProposeAdminUseCase);
  private readonly _notification = inject(NotificationService);
  private readonly _modal = injectModal();

  private readonly _session = signal<ProposerAdministrateurSession | null>(null);
  private readonly _submitError = signal<string | null>(null);
  private readonly _emails = signal<string[]>([]);

  public readonly emails = this._emails.asReadonly();
  public readonly isSending = this._adminPropositionsStore.proposeAdminIsPending;
  public readonly organisme = computed(() => this._session()?.organisme ?? '');
  public readonly submitError = this._submitError.asReadonly();

  public get maxEmails(): number {
    return ADMIN_PROPOSITION_MAX_EMAILS;
  }

  public async open(): Promise<void> {
    const opId = this._opStore.selectedOpId();
    if (!opId) {
      return;
    }

    const session: ProposerAdministrateurSession = {
      opId,
      organisme: this._opStore.selectedOpData()?.nom || 'votre organisme',
    };
    this._session.set(session);
    this._emails.set([]);
    this._submitError.set(null);

    await this._modal.open({
      type: 'open',
      component: ProposerAdministrateurModalComponent,
      hideCloseButton: true,
      size: 'small',
    });

    if (this._isCurrent(session)) {
      this._session.set(null);
    }
  }

  public cancel(): void {
    this._modal.close();
  }

  public async submit(emails: string[]): Promise<void> {
    const session = this._session();
    if (!session) {
      return;
    }

    this._submitError.set(null);
    const outcome = await this._proposeAdmin.execute({ opId: session.opId, emails });

    if (outcome.status === ProposeAdminStatus.SENT) {
      this._showSuccess(outcome.emails, session);
    } else if (outcome.status !== ProposeAdminStatus.ABORTED) {
      this._showFailure(outcome, session);
    }
  }

  private _showSuccess(emails: string[], session: ProposerAdministrateurSession): void {
    if (this._isCurrent(session)) {
      this._modal.close();
    }
    this._notification.success(proposeAdminSuccess(emails, session.organisme));
  }

  private _showFailure(
    failure: ProposeAdminFailure,
    session: ProposerAdministrateurSession,
  ): void {
    const message = proposeAdminErrorMessage(failure, session.organisme);
    if (!this._isCurrent(session)) {
      this._notification.error({ description: message });
      return;
    }
    if (failure.status === ProposeAdminStatus.PARTIALLY_FAILED) {
      this._emails.set(failure.emails);
    }
    this._submitError.set(message);
  }

  private _isCurrent(session: ProposerAdministrateurSession): boolean {
    return this._session() === session;
  }
}
