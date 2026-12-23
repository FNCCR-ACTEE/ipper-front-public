export const CONSENTEMENT_SUPPORT_EMAIL = 'contact@ipper.fr';

export const RELANCER_ADMIN_SUBJECT =
  "IPPER – Activer la récupération automatique des consommations d'électricité";

export const CONTACT_SUPPORT_SUBJECT =
  "IPPER – Aide pour activer la récupération des consommations d'électricité";

export interface BandeauMailtoIdentity {
  collectivite: string;
  prenom: string;
  nom: string;
  email: string;
}

function buildMailto(recipients: string[], subject: string, body: string): string {
  const to = recipients.filter((email) => email.trim().length > 0).join(',');
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function fullName(identity: BandeauMailtoIdentity): string {
  return `${identity.prenom} ${identity.nom}`.trim();
}

export function relancerAdminMailto(
  adminEmails: string[],
  identity: BandeauMailtoIdentity,
): string {
  const body = [
    'Bonjour,',
    '',
    `J'utilise IPPER pour ${identity.collectivite}. La plateforme peut récupérer automatiquement jusqu'à 36 mois d'historique de nos consommations d'électricité avec une mise à jour mensuelle.`,
    '',
    "Seul un administrateur peut donner cet accord : pourriez-vous l'activer depuis IPPER ? Cela prend environ 2 minutes.",
    '',
    'Merci beaucoup,',
    fullName(identity),
  ].join('\r\n');

  return buildMailto(adminEmails, RELANCER_ADMIN_SUBJECT, body);
}

export function contacterSupportMailto(identity: BandeauMailtoIdentity): string {
  const body = [
    'Bonjour,',
    '',
    `Je suis utilisateur·rice d'IPPER pour ${identity.collectivite} et je souhaite activer la récupération automatique de nos consommations d'électricité. N'étant pas administrateur, je ne peux pas donner l'accord moi-même.`,
    '',
    "Pourriez-vous m'aider en me donnant la marche à suivre ?",
    '',
    "Merci d'avance,",
    `${fullName(identity)} – ${identity.email}`,
  ].join('\r\n');

  return buildMailto([CONSENTEMENT_SUPPORT_EMAIL], CONTACT_SUPPORT_SUBJECT, body);
}
