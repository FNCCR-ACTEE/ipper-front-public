import type { IconName } from '@shared/components/icons/icon/icon-names';
import { Tools } from '@shared/tools/tools';
import { sortBy } from 'lodash';

export enum Usages {
  administratif = 'Administratif et bureaux',
  alimentation_eau = 'Alimentation en eau',
  autres = 'Autres',
  autre_etablissement_scolaire = 'Autre établissement scolaire / formation',
  batiments_usine = "Bâtiments d'usine et d'ateliers",
  bibliotheque_mediatheque = 'Bibliothèque / médiathèque',
  cimetiere = 'Cimetière et pompes funèbres',
  college = 'Collège',
  commerce = 'Commerce',
  cultuel = 'Lieux de culte',
  ecole = 'Écoles (maternelle / primaire)',
  equipement_culturel = 'Équipement culturel (théâtre, musées, salle de spectacle…)',
  equipement_loisirs = 'Équipement de loisirs',
  equipement_sportif = 'Équipement sportif (hors piscines)',
  etablissements_sanitaires = 'Établissement sanitaire (dont hôpitaux)',
  forces_armees = 'Forces armées',
  gestion_dechets = 'Gestion des déchets',
  logement_habitation = 'Logement',
  lycee = 'Lycée',
  mairie = 'Mairie',
  medico_social = 'Médico-social (dont EHPAD)',
  petite_enfance = 'Petite enfance (dont crèche)',
  piscine = 'Piscine / centre aquatique',
  restauration_collective = 'Restauration collective',
  salle_fetes_polyvalente = 'Salle des fêtes / salle polyvalente',
  salles_serveurs_centres_exploitation_informatique = "Salles serveurs et centres d'exploitation informatiques",
  secours_pompiers = 'Centre de secours / pompiers',
  traitement_eaux_residuaires = 'Traitement des eaux résiduaires',
  universite_enseignement_superieur = 'Universités et enseignement supérieur',
}

export type Usage = keyof typeof Usages;

export const USAGE_ICONS: Record<Usage, IconName> = {
  administratif: 'admin_office',
  alimentation_eau: 'water',
  autres: 'other',
  autre_etablissement_scolaire: 'training',
  batiments_usine: 'factory',
  bibliotheque_mediatheque: 'cultural',
  cimetiere: 'cemetery',
  college: 'middle_school',
  commerce: 'shop',
  cultuel: 'worship',
  ecole: 'school',
  equipement_culturel: 'theater',
  equipement_loisirs: 'recreational',
  equipement_sportif: 'sports',
  etablissements_sanitaires: 'medical_services',
  forces_armees: 'army',
  gestion_dechets: 'waste',
  logement_habitation: 'housing',
  lycee: 'education',
  mairie: 'mairie',
  medico_social: 'health',
  petite_enfance: 'social',
  piscine: 'pool',
  restauration_collective: 'food_service',
  salle_fetes_polyvalente: 'celebration',
  salles_serveurs_centres_exploitation_informatique: 'server',
  secours_pompiers: 'emergency',
  traitement_eaux_residuaires: 'wastewater_treatment',
  universite_enseignement_superieur: 'university',
};

export const USAGE_COLORS: Record<Usage, string> = {
  administratif: 'var(--other-light-wood)',
  alimentation_eau: 'var(--other-sky-blue)',
  autres: 'var(--other-matcha)',
  autre_etablissement_scolaire: 'var(--other-mauve)',
  batiments_usine: 'var(--other-yellow)',
  bibliotheque_mediatheque: 'var(--main-accent-plus-35)',
  cimetiere: 'var(--other-water-green)',
  college: 'var(--other-lilac)',
  commerce: 'var(--signal-error-70)',
  cultuel: 'var(--other-sage-green)',
  ecole: 'var(--other-mystic)',
  equipement_culturel: 'var(--main-accent-plus-25)',
  equipement_loisirs: 'var(--main-accent-plus-55)',
  equipement_sportif: 'var(--main-accent-plus-45)',
  etablissements_sanitaires: 'var(--other-sunset)',
  forces_armees: 'var(--other-khaki)',
  gestion_dechets: 'var(--other-yellow-green)',
  logement_habitation: 'var(--other-coral)',
  lycee: 'var(--other-bright-lilac)',
  mairie: 'var(--signal-warning-40)',
  medico_social: 'var(--other-blossom)',
  petite_enfance: 'var(--other-old-rose)',
  piscine: 'var(--other-turquoise)',
  restauration_collective: 'var(--other-cream)',
  salle_fetes_polyvalente: 'var(--outstanding-accent-plus-50)',
  salles_serveurs_centres_exploitation_informatique: 'var(--other-camel-dark)',
  secours_pompiers: 'var(--other-camel)',
  traitement_eaux_residuaires: 'var(--other-iguana-green)',
  universite_enseignement_superieur: 'var(--other-lavender)',
};

export interface UsageOption {
  value: Usage;
  label: Usages;
  icon: IconName;
}

export class UsagesUtils {
  /**
   * Retourne la clé attendu par le serveur pour un usage donné
   */
  public static getUsageKey(usage: Usages | null): Usage | null {
    if (usage === null) {
      return null;
    }

    const key = Object.keys(Usages).find((k) => Usages[k as Usage] === usage) as
      Usage | undefined;

    return key || null;
  }

  /**
   * Retourne une valeur lisible par l'utilisateur pour une clé d'usage
   */
  public static getUsageLabel(usage: string): Usages {
    return Usages[usage as Usage];
  }

  /**
   * Retourne une liste des Usages pour une utilisation dans un select
   */
  public static get usageOptions(): UsageOption[] {
    return sortBy(
      (Object.keys(Usages) as Usage[]).map((k) => ({
        value: k,
        label: Usages[k],
        icon: USAGE_ICONS[k],
      })),
      [(usageOption) => Tools.normalizeString(usageOption.label.toLocaleLowerCase())],
      ['asc'],
    );
  }

  /**
   * Retourne la bonne icône pour l'usage
   */
  public static getUsageIcon(usage: Usage): IconName {
    return USAGE_ICONS[usage];
  }

  /**
   * Retourne la couleur (token CSS) associée à l'usage
   */
  public static getUsageColor(usage: Usage): string {
    return USAGE_COLORS[usage];
  }
}
