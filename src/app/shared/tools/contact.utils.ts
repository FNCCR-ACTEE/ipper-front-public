import {
  UnknownOpMailtoData,
  UnknownPrivateOpMailtoData,
} from '@features/contact/contact.models';

export class ContactUtils {
  private static readonly _supportEmail = 'contact@ipper.fr';
  static readonly faqUrl = 'https://ipper.zendesk.com/hc/fr';
  static readonly supportFormUrl = 'https://ipper.zendesk.com/hc/fr/requests/new';

  private static _buildMailto(subject: string, body: string, email?: string): string {
    return `mailto:${email || this._supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  static createMailToSupportLink(): string {
    const subject = 'IPPER - Demande membre (phase pilote)';
    const content = `Bonjour,

Je vous contacte concernant l'utilisation de la plateforme IPPER.



Ma question / demande / problématique porte sur :
[merci de supprimer la ou les mentions inutiles]

• la compréhension du projet IPPER

• l'utilisation de la plateforme / un bug rencontré

• une suggestion d'amélioration



Précision de ma demande :
[merci de détailler votre demande et, si besoin, d'ajouter une capture d'écran]



Informations utiles pour le traitement de votre demande :
Nom / Prénom :
Collectivité / organisme :
N° SIREN :



Merci par avance pour votre retour.



Cordialement`;

    return this._buildMailto(subject, content);
  }

  static createUnknownOpMailtoLink(data: UnknownOpMailtoData): string {
    const subject = `Demande d'intégration d'un organisme public non référencé - ${data.raisonSociale} (SIREN ${data.siren})`;

    const body = [
      'Bonjour,',
      '',
      'Je souhaite créer un compte sur IPPER pour un organisme public qui ne semble pas encore référencé.',
      '',
      'Informations détectées lors de ma connexion :',
      '',
      ` - Organisation : ${data.raisonSociale}`,
      ` - SIREN : ${data.siren}`,
      ` - SIRET : ${data.siret}`,
      '',
      'Mes informations :',
      '',
      ` - Nom : ${data.prenom} ${data.nom}`,
      ` - Email : ${data.email}`,
      '',
      '',
      "Merci de procéder à l'intégration de cet organisme afin que je puisse finaliser la création de mon compte.",
      '',
      'Je reste disponible si des informations complémentaires sont nécessaires.',
      '',
      'Cordialement,',
      `${data.prenom} ${data.nom}`,
    ].join('\r\n');

    return this._buildMailto(subject, body);
  }

  static createPrivateEntityMailtoLink(data: UnknownOpMailtoData): string {
    const subject = `Demande d'accès - Entité privée détectée - ${data.raisonSociale} (SIREN ${data.siren})`;

    const body = [
      'Bonjour,',
      '',
      'Je souhaite créer un compte sur IPPER, mais mon organisme a été identifié comme une entité privée.',
      '',
      'Informations détectées lors de ma connexion :',
      '',
      ` - Organisation : ${data.raisonSociale}`,
      ` - SIREN : ${data.siren}`,
      ` - SIRET : ${data.siret}`,
      '',
      'Mes informations :',
      '',
      ` - Nom : ${data.prenom} ${data.nom}`,
      ` - Email : ${data.email}`,
      '',
      'Je reste disponible si des informations complémentaires sont nécessaires.',
      '',
      'Cordialement,',
      `${data.prenom} ${data.nom}`,
    ].join('\r\n');

    return this._buildMailto(subject, body);
  }

  static createUnknownPrivateEntityMailtoLink(data: UnknownPrivateOpMailtoData): string {
    const subject = `IPPER – Identité inconnue`;

    const body = [
      'Bonjour,',
      '',
      "Je vous contacte concernant l'utilisation de la plateforme IPPER.",
      '',
      ' Ma  demande porte sur la création de mon compte sur la plateforme',
      '',
      'Précision de ma demande :',
      "[merci de détailler votre demande et, si besoin, d'ajouter une capture d'écran]",
      '',
      '',
      '',
      'Informations utiles pour le traitement de votre demande :',
      '',
      ` - Nom : ${data.prenom} ${data.nom}`,
      ` - Organisation : ${data.raisonSociale}`,
      ` - SIREN : ${data.siren}`,
      '',
      'Merci par avance pour votre retour.',
      '',
      'Cordialement,',
      `${data.prenom} ${data.nom}`,
    ].join('\r\n');

    return this._buildMailto(subject, body);
  }
}
