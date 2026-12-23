import { personFullName } from '@shared/tools/person.utils';
import { formatShortDate } from '@shared/tools/tools';
import { AdminProposition } from '@domains/admin-propositions/admin-propositions.models';

export type EncartFormat = 'page' | 'drawer';

export const NOTIFY_ADMINS_ERROR_LABEL =
  'La notification n’a pas pu être envoyée. Merci de réessayer.';

export function undeclaredAdminTitle(organisme: string): string {
  return `Aucune collectivité adhérente déclarée pour ${organisme}`;
}

export function undeclaredAdminText(organisme: string, otherUsersCount: number): string {
  const subject =
    otherUsersCount <= 0
      ? 'vous n’avez'
      : otherUsersCount === 1
        ? `vous et l’autre utilisateur de ${organisme} n’avez`
        : `vous et les ${otherUsersCount} autres utilisateurs de ${organisme} n’avez`;
  return (
    `Tant que ce périmètre n’est pas déclaré, ${subject} accès qu’à ${organisme}. ` +
    'La liste est pré-remplie à partir de la base Banatic : il vous reste à la vérifier.'
  );
}

export function declareButtonLabel(format: EncartFormat): string {
  return format === 'drawer'
    ? 'Déclarer les collectivités adhérentes'
    : 'Déclarer les collectivités';
}

export function pendingAdminsTitle(organisme: string, adminCount: number): string {
  return adminCount > 1
    ? `Les administrateurs de ${organisme} n’ont pas encore déclaré les collectivités adhérentes`
    : `L’administrateur de ${organisme} n’a pas encore déclaré les collectivités adhérentes`;
}

export function pendingAdminsText(organisme: string): string {
  return `En attendant, votre accès est limité à ${organisme}.`;
}

export function notifyAdminsLabel(adminCount: number): string {
  return adminCount > 1
    ? 'Notifier vos administrateurs'
    : 'Notifier votre administrateur';
}

export function adminsNotifiedToast(
  organisme: string,
  adminCount: number,
): { label: string; description: string } {
  if (adminCount > 1) {
    return {
      label: 'Administrateurs notifiés',
      description: `Un e-mail a été envoyé à vos ${adminCount} administrateurs pour leur demander de déclarer les collectivités adhérentes de ${organisme}.`,
    };
  }
  return {
    label: 'Administrateur notifié',
    description: `Un e-mail a été envoyé à votre administrateur pour lui demander de déclarer les collectivités adhérentes de ${organisme}.`,
  };
}

export const NO_ADMIN_TITLE = 'Aucune collectivité adhérente déclarée';

export function noAdminText(organisme: string): string {
  return (
    `Seul un administrateur de ${organisme} peut déclarer les collectivités adhérentes. ` +
    'Aucun administrateur n’est actuellement désigné pour votre organisme.'
  );
}

export function sentInvitationLabel(invitation: AdminProposition): string {
  const author = personFullName(invitation.proposedBy);
  const byAuthor = author ? ` par ${author}` : '';
  const date = formatShortDate(invitation.createdAt);
  const onDate = date ? ` le ${date}` : '';
  return `Invitation envoyée${byAuthor}${onDate} à ${invitation.email}`;
}

export function collectivitesCountLabel(count: number): string {
  return count > 1
    ? `${count} collectivités adhérentes`
    : `${count} collectivité adhérente`;
}

export const MISSING_COLLECTIVITE_LABEL = 'Une collectivité manque ?';

export function managedListLabel(adminCount: number): string {
  if (adminCount > 1) {
    return 'Liste gérée par vos administrateurs';
  }
  return adminCount === 1
    ? 'Liste gérée par votre administrateur'
    : 'Liste gérée par votre organisme';
}

export const EDIT_LIST_NOTE =
  '« Modifier la liste » remplace la liste complète par un nouvel import.';

export const ASK_ADMIN_NOTE =
  'Une collectivité manque ou n’adhère plus ? Contactez votre administrateur.';
