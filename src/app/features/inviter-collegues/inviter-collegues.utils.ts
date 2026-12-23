import {
  InviteColleaguesOutcome,
  InviteColleaguesStatus,
} from '@domains/authentication/authentication.models';

export function inviteColleaguesSuccessMessage(sentCount: number): string {
  return sentCount > 1
    ? `Les ${sentCount} invitations ont été envoyées.`
    : 'L’invitation a été envoyée.';
}

export function inviteColleaguesErrorMessage({
  status,
  failedEmails,
}: InviteColleaguesOutcome): string {
  switch (status) {
    case InviteColleaguesStatus.PARTIALLY_FAILED:
      return failedEmails.length > 1
        ? `Les invitations n’ont pas pu être envoyées à ${failedEmails.join(', ')}. Merci de réessayer.`
        : `L’invitation n’a pas pu être envoyée à ${failedEmails[0]}. Merci de réessayer.`;
    case InviteColleaguesStatus.UNAVAILABLE:
      return 'Le service d’envoi des invitations est momentanément indisponible. Merci de réessayer dans quelques minutes.';
    default:
      return failedEmails.length > 1
        ? 'Les invitations n’ont pas pu être envoyées. Merci de réessayer.'
        : 'L’invitation n’a pas pu être envoyée. Merci de réessayer.';
  }
}
