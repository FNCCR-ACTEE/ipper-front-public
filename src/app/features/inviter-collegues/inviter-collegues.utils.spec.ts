import { InviteColleaguesStatus } from '@domains/authentication/authentication.models';
import {
  inviteColleaguesErrorMessage,
  inviteColleaguesSuccessMessage,
} from './inviter-collegues.utils';

describe('inviteColleaguesSuccessMessage', () => {
  it('should adapt to the number of invitations', () => {
    expect(inviteColleaguesSuccessMessage(1)).toBe('L’invitation a été envoyée.');
    expect(inviteColleaguesSuccessMessage(3)).toBe('Les 3 invitations ont été envoyées.');
  });
});

describe('inviteColleaguesErrorMessage', () => {
  const outcome = (status: InviteColleaguesStatus, failedEmails: string[]) => ({
    status,
    sentCount: 0,
    failedEmails,
  });

  it('should list the refused addresses', () => {
    expect(
      inviteColleaguesErrorMessage(
        outcome(InviteColleaguesStatus.PARTIALLY_FAILED, ['a@b.fr']),
      ),
    ).toBe('L’invitation n’a pas pu être envoyée à a@b.fr. Merci de réessayer.');
    expect(
      inviteColleaguesErrorMessage(
        outcome(InviteColleaguesStatus.PARTIALLY_FAILED, ['a@b.fr', 'c@d.fr']),
      ),
    ).toBe(
      'Les invitations n’ont pas pu être envoyées à a@b.fr, c@d.fr. Merci de réessayer.',
    );
  });

  it('should say when the sending service is unavailable', () => {
    expect(
      inviteColleaguesErrorMessage(
        outcome(InviteColleaguesStatus.UNAVAILABLE, ['a@b.fr']),
      ),
    ).toBe(
      'Le service d’envoi des invitations est momentanément indisponible. Merci de réessayer dans quelques minutes.',
    );
  });

  it('should ask to retry on any other failure', () => {
    expect(
      inviteColleaguesErrorMessage(outcome(InviteColleaguesStatus.FAILED, ['a@b.fr'])),
    ).toBe('L’invitation n’a pas pu être envoyée. Merci de réessayer.');
    expect(
      inviteColleaguesErrorMessage(
        outcome(InviteColleaguesStatus.FAILED, ['a@b.fr', 'c@d.fr']),
      ),
    ).toBe('Les invitations n’ont pas pu être envoyées. Merci de réessayer.');
  });
});
