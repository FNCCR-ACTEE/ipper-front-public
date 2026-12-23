import type { ObjectValues } from '@shared/tools/tools';

export const DEMANDES_AJOUTS_TABS = {
  PRIVES: 'organismes-prives',
  PUBLICS: 'organismes-publics',
} as const;
export type DemandesAjoutsTab = ObjectValues<typeof DEMANDES_AJOUTS_TABS>;

export const DEMANDES_AJOUTS_SEARCH_PLACEHOLDER = 'Nº SIREN, nom de collectivité';

export enum DemandeAjoutOpStatut {
  EN_ATTENTE = 'en_attente',
  VALIDEE = 'validee',
  REFUSEE = 'refusee',
}

export interface DemandeAjoutOpRow extends Record<string, unknown> {
  id: string;
  userId: string;
  requestedAt: string;
  nom: string;
  prenom: string;
  fullName: string;
  statut: DemandeAjoutOpStatut;
  role: string | null;
  roleLabel: string;
  collectivite: string;
  siren: string;
  email: string;
}

export interface DemandeStatutOption {
  value: DemandeAjoutOpStatut;
  label: string;
  badgeColor: string;
  iconName: 'hourglass' | 'checkmark' | 'close';
}

export const DEMANDE_AJOUT_COLUMNS = {
  date: 'Date de demande',
  name: 'Nom et Prénom',
  statut: 'Statut de la demande',
  roles: 'Rôle.s',
  collectivite: 'Collectivité',
  collectiviteRattachement: 'Collectivité de rattachement',
  siren: 'Siren',
  email: 'Adresse mail',
  action: 'Action',
} as const;

export const DEMANDE_STATUT_OPTIONS: DemandeStatutOption[] = [
  {
    value: DemandeAjoutOpStatut.EN_ATTENTE,
    label: 'En attente',
    badgeColor: 'var(--signal-warning-75)',
    iconName: 'hourglass',
  },
  {
    value: DemandeAjoutOpStatut.VALIDEE,
    label: 'Validée',
    badgeColor: 'var(--signal-success-alpha-20)',
    iconName: 'checkmark',
  },
  {
    value: DemandeAjoutOpStatut.REFUSEE,
    label: 'Demande refusée',
    badgeColor: 'var(--signal-error-85)',
    iconName: 'close',
  },
];

export function demandeStatutOption(statut: DemandeAjoutOpStatut): DemandeStatutOption {
  return (
    DEMANDE_STATUT_OPTIONS.find((option) => option.value === statut) ??
    DEMANDE_STATUT_OPTIONS[0]
  );
}

export function isDemandeAjoutOpStatut(value: unknown): value is DemandeAjoutOpStatut {
  return DEMANDE_STATUT_OPTIONS.some((option) => option.value === value);
}
