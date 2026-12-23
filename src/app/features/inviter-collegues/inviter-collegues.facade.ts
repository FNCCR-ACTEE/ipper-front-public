import { computed, inject, Injectable, signal } from '@angular/core';
import { InviteColleaguesStatus } from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { InviteColleaguesUseCase } from '@domains/authentication/use-cases/invite-colleagues.usecase';
import { OpStore } from '@domains/op/op.store';
import { injectModal } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import {
  inviteColleaguesErrorMessage,
  inviteColleaguesSuccessMessage,
} from './inviter-collegues.utils';
import { InviterColleguesModalComponent } from './ui/inviter-collegues-modal/inviter-collegues-modal.component';

@Injectable()
export class InviterColleguesFacade {
  private readonly _opStore = inject(OpStore);
  private readonly _authStore = inject(AuthenticationStore);
  private readonly _inviteColleagues = inject(InviteColleaguesUseCase);
  private readonly _notification = inject(NotificationService);
  private readonly _modal = injectModal();

  private readonly _emails = signal<string[]>([]);
  private readonly _submitError = signal<string | null>(null);

  public readonly emails = this._emails.asReadonly();
  public readonly submitError = this._submitError.asReadonly();
  public readonly isSending = this._authStore.sendInvitationsIsPending;
  public readonly organisme = computed(() => this._opStore.selectedOpData()?.nom ?? '');

  public async open(): Promise<void> {
    this._emails.set([]);
    this._submitError.set(null);

    await this._modal.open({
      type: 'open',
      component: InviterColleguesModalComponent,
      hideCloseButton: true,
      size: 'small',
    });
  }

  public cancel(): void {
    this._modal.close();
  }

  public async submit(emails: string[]): Promise<void> {
    this._submitError.set(null);
    const outcome = await this._inviteColleagues.execute(emails);

    if (outcome.status === InviteColleaguesStatus.ABORTED) {
      return;
    }
    if (outcome.sentCount > 0) {
      this._notification.success({
        description: inviteColleaguesSuccessMessage(outcome.sentCount),
      });
    }
    if (outcome.status === InviteColleaguesStatus.SENT) {
      this._modal.close();
      return;
    }

    this._emails.set(outcome.failedEmails);
    this._submitError.set(inviteColleaguesErrorMessage(outcome));
  }
}
