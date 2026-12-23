import type { IconName } from '@shared/components/icons/icon/icon-names';
import {
  CONSOMMATION_STATUS,
  ConsommationResponse,
  ConsommationStatus,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { ConsommationRowAction } from './consommation-row-actions';

export interface ConsommationAnnualStatusTag {
  label: string;
  color: string;
  icon: IconName;
  tooltip: string | null;
}

export interface ComparaisonMensuelleSeries {
  year: number;
  values: (number | null)[];
}

export interface ConsommationSourceTag {
  label: string;
  tooltip: string | null;
  badgeColor: string;
  icon: IconName;
}

export type ConsommationValueStyle = 'retenue' | 'ecartee' | 'concurrente' | 'absente';

export interface ConsommationValueLine {
  label: string | null;
  value: number | null;
  unit: string;
  style: ConsommationValueStyle;
  srPrefix: string | null;
}

export interface ConsommationDetailLine {
  text: string;
  italic: boolean;
}

export interface ConsommationMensuelleRow {
  entity: ConsommationResponse | null;
  annee: number;
  mois: number;
  moisLabel: string;
  status: ConsommationStatus;
  isConflict: boolean;
  values: ConsommationValueLine[];
  /** kWh PCI de la valeur retenue. Renseigné seulement pour le gaz. */
  energieFinale: number | null;
  source: ConsommationSourceTag;
  details: ConsommationDetailLine[];
  actions: ConsommationRowAction[];
  resolveAriaLabel: string;
  actionsAriaLabel: string;
}

export interface SourceTagConfig {
  label: (distributor: string) => string;
  tooltip: (distributor: string, isConnectedDistributor: boolean) => string | null;
  badgeColor: string;
  icon: ConsommationSourceTag['icon'];
}

export const SOURCE_TAG_CONFIG: Record<ConsommationStatus, SourceTagConfig> = {
  [CONSOMMATION_STATUS.API]: {
    label: (distributor) => distributor,
    tooltip: (distributor) => `Valeur télérelevée transmise par ${distributor}.`,
    badgeColor: 'var(--signal-success-alpha-20)',
    icon: 'remote',
  },
  [CONSOMMATION_STATUS.CONFLICT]: {
    label: () => 'Conflit',
    tooltip: (distributor) =>
      `Une saisie manuelle existait avant l'arrivée de la donnée ${distributor}. ` +
      `Veuillez résoudre le conflit et faire un choix.`,
    badgeColor: 'var(--signal-warning-75)',
    icon: 'warning-round',
  },
  [CONSOMMATION_STATUS.MANUAL]: {
    label: () => 'Saisie manuelle',
    tooltip: (distributor, isConnectedDistributor) =>
      isConnectedDistributor
        ? `Valeur entrée manuellement, en l'absence de donnée ${distributor}.`
        : null,
    badgeColor: 'var(--surface-background-empty)',
    icon: 'keyboard',
  },
  [CONSOMMATION_STATUS.PENDING]: {
    label: (distributor) => `En attente ${distributor}`,
    tooltip: (distributor) => `Aucune donnée ${distributor} reçue pour cette période.`,
    badgeColor: 'var(--neutral-alpha-10)',
    icon: 'refresh',
  },
  [CONSOMMATION_STATUS.MANUAL_CORRECTION]: {
    label: () => 'Correction manuelle',
    tooltip: (distributor) =>
      `Valeur ${distributor} corrigée manuellement par un membre.`,
    badgeColor: 'var(--surface-background-light-main)',
    icon: 'keyboard',
  },
};
