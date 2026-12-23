import {
  ProposeAdminFailure,
  ProposeAdminStatus,
} from '@domains/admin-propositions/admin-propositions.models';

export function proposeAdminSuccess(
  emails: string[],
  organisme: string,
): { label: string; description: string } {
  if (emails.length <= 1) {
    return {
      label: 'Invitation envoyée',
      description: `${emails[0] ?? ''} est invité·e à devenir administrateur de ${organisme}.`,
    };
  }
  return {
    label: `${emails.length} invitations envoyées`,
    description: `Les personnes invitées ont reçu un e-mail pour devenir administrateur de ${organisme}.`,
  };
}

export function proposeAdminFailureMessage(emailCount: number): string {
  return emailCount > 1
    ? 'Les invitations n’ont pas pu être envoyées. Merci de réessayer.'
    : 'L’invitation n’a pas pu être envoyée. Merci de réessayer.';
}

export function proposeAdminRejectedMessage(emailCount: number): string {
  return emailCount > 1
    ? 'Les invitations n’ont pas pu être envoyées. Vérifiez les adresses saisies.'
    : 'L’invitation n’a pas pu être envoyée. Vérifiez l’adresse saisie.';
}

export function proposeAdminPartialFailureMessage(failedEmails: string[]): string {
  if (failedEmails.length === 1) {
    return `L’invitation n’a pas pu être envoyée à ${failedEmails[0]}. Merci de réessayer.`;
  }
  return `Les invitations n’ont pas pu être envoyées à ${failedEmails.join(', ')}. Merci de réessayer.`;
}

export function proposeAdminAdministratorFoundMessage(organisme: string): string {
  return `${organisme} a désormais un administrateur : l’invitation n’est plus nécessaire.`;
}

export function proposeAdminErrorMessage(
  { status, emails }: ProposeAdminFailure,
  organisme: string,
): string {
  switch (status) {
    case ProposeAdminStatus.PARTIALLY_FAILED:
      return proposeAdminPartialFailureMessage(emails);
    case ProposeAdminStatus.ADMINISTRATOR_FOUND:
      return proposeAdminAdministratorFoundMessage(organisme);
    case ProposeAdminStatus.REJECTED:
      return proposeAdminRejectedMessage(emails.length);
    case ProposeAdminStatus.FAILED:
      return proposeAdminFailureMessage(emails.length);
  }
}
