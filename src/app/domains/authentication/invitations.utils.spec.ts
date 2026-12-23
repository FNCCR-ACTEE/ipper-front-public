import { HttpErrorResponse } from '@angular/common/http';
import { InviteColleaguesStatus } from './authentication.models';
import { resolveInvitationOutcome } from './invitations.utils';

describe('resolveInvitationOutcome', () => {
  const emails = ['a@b.fr', 'c@d.fr'];

  it('should be sent when every invitation is queued', () => {
    expect(
      resolveInvitationOutcome(
        { status: 'success', value: { total: 2, queued: 2, failedEmails: [] } },
        emails,
      ),
    ).toEqual({ status: InviteColleaguesStatus.SENT, sentCount: 2, failedEmails: [] });
  });

  it('should be partially failed when some addresses are refused', () => {
    expect(
      resolveInvitationOutcome(
        { status: 'success', value: { total: 2, queued: 1, failedEmails: ['c@d.fr'] } },
        emails,
      ),
    ).toEqual({
      status: InviteColleaguesStatus.PARTIALLY_FAILED,
      sentCount: 1,
      failedEmails: ['c@d.fr'],
    });
  });

  it('should be unavailable when the queue answers 503', () => {
    expect(
      resolveInvitationOutcome(
        { status: 'error', error: new HttpErrorResponse({ status: 503 }) },
        emails,
      ),
    ).toEqual({
      status: InviteColleaguesStatus.UNAVAILABLE,
      sentCount: 0,
      failedEmails: emails,
    });
  });

  it('should be failed on any other error', () => {
    expect(
      resolveInvitationOutcome(
        { status: 'error', error: new HttpErrorResponse({ status: 422 }) },
        emails,
      ).status,
    ).toBe(InviteColleaguesStatus.FAILED);
  });

  it('should be aborted when the request was cancelled', () => {
    expect(resolveInvitationOutcome({ status: 'aborted' }, emails).status).toBe(
      InviteColleaguesStatus.ABORTED,
    );
  });
});
