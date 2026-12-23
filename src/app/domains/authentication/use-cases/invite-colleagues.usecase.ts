import { inject, Injectable } from '@angular/core';
import { uniqueEmails } from '@shared/tools/email.utils';
import { InviteColleaguesOutcome } from '../authentication.models';
import { AuthenticationStore } from '../authentication.store';
import { resolveInvitationOutcome } from '../invitations.utils';

@Injectable({ providedIn: 'root' })
export class InviteColleaguesUseCase {
  private readonly _authStore = inject(AuthenticationStore);

  async execute(emails: string[]): Promise<InviteColleaguesOutcome> {
    const recipients = uniqueEmails(emails);
    const result = await this._authStore.sendInvitations(recipients);
    return resolveInvitationOutcome(result, recipients);
  }
}
