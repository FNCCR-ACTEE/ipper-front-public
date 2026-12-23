import { HttpErrorResponse } from '@angular/common/http';
import { ProposeAdminStatus } from './admin-propositions.models';
import { resolveProposeAdminOutcome } from './admin-propositions.utils';

const EMAILS = ['maire@commune.fr', 'dgs@commune.fr'];

describe('resolveProposeAdminOutcome', () => {
  it('should report the sent emails', () => {
    expect(
      resolveProposeAdminOutcome(
        { status: 'success', value: { total: 2, queued: 2, failedEmails: [] } },
        EMAILS,
      ),
    ).toEqual({ status: ProposeAdminStatus.SENT, emails: EMAILS });
  });

  it('should report only the failed emails on a partial failure', () => {
    expect(
      resolveProposeAdminOutcome(
        {
          status: 'success',
          value: { total: 2, queued: 1, failedEmails: ['dgs@commune.fr'] },
        },
        EMAILS,
      ),
    ).toEqual({
      status: ProposeAdminStatus.PARTIALLY_FAILED,
      emails: ['dgs@commune.fr'],
    });
  });

  it.each([
    [409, ProposeAdminStatus.ADMINISTRATOR_FOUND],
    [422, ProposeAdminStatus.REJECTED],
    [503, ProposeAdminStatus.FAILED],
  ])('should interpret the http error %i as %s', (code, status) => {
    expect(
      resolveProposeAdminOutcome(
        { status: 'error', error: new HttpErrorResponse({ status: code }) },
        EMAILS,
      ),
    ).toEqual({ status, emails: EMAILS });
  });

  it('should report an aborted send', () => {
    expect(resolveProposeAdminOutcome({ status: 'aborted' }, EMAILS).status).toBe(
      ProposeAdminStatus.ABORTED,
    );
  });
});
