import { inject, Injectable } from '@angular/core';
import { ConsentementsStore } from '@domains/consentements/consentements.store';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';
import { uniqueEmails } from '@shared/tools/email.utils';
import {
  ProposeAdminOutcome,
  ProposeAdminPayload,
  ProposeAdminStatus,
} from '../admin-propositions.models';
import { AdminPropositionsStore } from '../admin-propositions.store';
import { resolveProposeAdminOutcome } from '../admin-propositions.utils';

@Injectable({ providedIn: 'root' })
export class ProposeAdminUseCase {
  private readonly _adminPropositionsStore = inject(AdminPropositionsStore);
  private readonly _declarationsPerimetreStore = inject(DeclarationsPerimetreStore);
  private readonly _consentementsStore = inject(ConsentementsStore);

  async execute({ opId, emails }: ProposeAdminPayload): Promise<ProposeAdminOutcome> {
    const recipients = uniqueEmails(emails);
    const result = await this._adminPropositionsStore.proposeAdmin({
      opId,
      emails: recipients,
    });
    const outcome = resolveProposeAdminOutcome(result, recipients);

    if (outcome.status === ProposeAdminStatus.ADMINISTRATOR_FOUND) {
      this._declarationsPerimetreStore.reloadStatut();
      this._consentementsStore.reloadBandeau();
    }
    return outcome;
  }
}
