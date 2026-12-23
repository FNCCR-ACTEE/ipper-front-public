import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { ApiBaseService } from '@core/services/api-base.service';
import {
  InviteBatchResponse,
  InviteColleaguesOutcome,
  InviteColleaguesStatus,
} from './authentication.models';

export function resolveInvitationOutcome(
  result: MutationResult<InviteBatchResponse>,
  emails: string[],
): InviteColleaguesOutcome {
  switch (result.status) {
    case 'success': {
      const { queued, failedEmails } = result.value;
      return {
        status:
          failedEmails.length > 0
            ? InviteColleaguesStatus.PARTIALLY_FAILED
            : InviteColleaguesStatus.SENT,
        sentCount: queued,
        failedEmails,
      };
    }
    case 'error':
      return {
        status: ApiBaseService.isHttpError(result.error, 503)
          ? InviteColleaguesStatus.UNAVAILABLE
          : InviteColleaguesStatus.FAILED,
        sentCount: 0,
        failedEmails: emails,
      };
    case 'aborted':
      return {
        status: InviteColleaguesStatus.ABORTED,
        sentCount: 0,
        failedEmails: emails,
      };
  }
}
