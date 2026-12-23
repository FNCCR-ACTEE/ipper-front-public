import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { ApiBaseService } from '@core/services/api-base.service';
import {
  ProposeAdminFailure,
  ProposeAdminOutcome,
  ProposeAdminResult,
  ProposeAdminStatus,
} from './admin-propositions.models';

export function resolveProposeAdminOutcome(
  result: MutationResult<ProposeAdminResult>,
  emails: string[],
): ProposeAdminOutcome {
  switch (result.status) {
    case 'success':
      return result.value.failedEmails.length > 0
        ? {
            status: ProposeAdminStatus.PARTIALLY_FAILED,
            emails: result.value.failedEmails,
          }
        : { status: ProposeAdminStatus.SENT, emails };
    case 'error':
      return { status: resolveErrorStatus(result.error), emails };
    case 'aborted':
      return { status: ProposeAdminStatus.ABORTED, emails };
  }
}

function resolveErrorStatus(error: unknown): ProposeAdminFailure['status'] {
  if (ApiBaseService.isHttpError(error, 409)) {
    return ProposeAdminStatus.ADMINISTRATOR_FOUND;
  }
  return ApiBaseService.isHttpError(error, 422)
    ? ProposeAdminStatus.REJECTED
    : ProposeAdminStatus.FAILED;
}
