import type { IconName } from '@shared/components/icons/icon/icon-names';
import {
  CONSOMMATION_STATUS,
  ConsommationStatus,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { ObjectValues } from '@shared/tools/tools';

export const CONSOMMATION_ROW_ACTION = {
  EDIT: 'edit',
  DELETE: 'delete',
  CREATE_CORRECTION: 'createCorrection',
  EDIT_MANUAL_ENTRY: 'editManualEntry',
  DELETE_MANUAL_ENTRY: 'deleteManualEntry',
  CREATE_MANUAL_ENTRY: 'createManualEntry',
  EDIT_CORRECTION: 'editCorrection',
  RESTORE_API_VALUE: 'restoreApiValue',
} as const;
export type ConsommationRowActionKind = ObjectValues<typeof CONSOMMATION_ROW_ACTION>;

type RowActionPermission = 'write' | 'delete';

export interface ConsommationRowActionContext {
  isConnectedDistributor: boolean;
  canWrite: boolean;
  canDelete: boolean;
}

interface RowActionConfig {
  label: (distributor: string) => string;
  icon: IconName;
  requires: RowActionPermission;
}

export interface ConsommationRowAction {
  kind: ConsommationRowActionKind;
  label: string;
  icon: IconName;
}

const ROW_ACTION_CONFIG: Record<ConsommationRowActionKind, RowActionConfig> = {
  [CONSOMMATION_ROW_ACTION.EDIT]: {
    label: () => 'Modifier',
    icon: 'edit',
    requires: 'write',
  },
  [CONSOMMATION_ROW_ACTION.DELETE]: {
    label: () => 'Supprimer',
    icon: 'delete',
    requires: 'delete',
  },
  [CONSOMMATION_ROW_ACTION.CREATE_CORRECTION]: {
    label: () => 'Saisir une correction',
    icon: 'edit',
    requires: 'write',
  },
  [CONSOMMATION_ROW_ACTION.EDIT_MANUAL_ENTRY]: {
    label: () => 'Modifier la saisie',
    icon: 'edit',
    requires: 'write',
  },
  [CONSOMMATION_ROW_ACTION.DELETE_MANUAL_ENTRY]: {
    label: () => 'Supprimer la saisie',
    icon: 'delete',
    requires: 'delete',
  },
  [CONSOMMATION_ROW_ACTION.CREATE_MANUAL_ENTRY]: {
    label: () => 'Saisir une valeur manuelle',
    icon: 'edit',
    requires: 'write',
  },
  [CONSOMMATION_ROW_ACTION.EDIT_CORRECTION]: {
    label: () => 'Modifier la correction',
    icon: 'edit',
    requires: 'write',
  },
  [CONSOMMATION_ROW_ACTION.RESTORE_API_VALUE]: {
    label: (distributor) => `Rétablir la valeur ${distributor}`,
    icon: 'refresh',
    requires: 'write',
  },
};

/**
 * Sur un PDL sans distributeur connecté il n'y a jamais de valeur télérelevée : le
 * statut ne discrimine rien, toutes les lignes proposent les mêmes actions.
 */
const NO_CONNECTED_DISTRIBUTOR_ACTIONS: ConsommationRowActionKind[] = [
  CONSOMMATION_ROW_ACTION.EDIT,
  CONSOMMATION_ROW_ACTION.DELETE,
];

/**
 * Le conflit est traité par un bouton « Résoudre » dédié dans la colonne d'actions :
 * pas de menu sur ces lignes.
 */
const CONNECTED_DISTRIBUTOR_ACTIONS: Record<
  ConsommationStatus,
  ConsommationRowActionKind[]
> = {
  [CONSOMMATION_STATUS.API]: [CONSOMMATION_ROW_ACTION.CREATE_CORRECTION],
  [CONSOMMATION_STATUS.MANUAL]: [
    CONSOMMATION_ROW_ACTION.EDIT_MANUAL_ENTRY,
    CONSOMMATION_ROW_ACTION.DELETE_MANUAL_ENTRY,
  ],
  [CONSOMMATION_STATUS.PENDING]: [CONSOMMATION_ROW_ACTION.CREATE_MANUAL_ENTRY],
  [CONSOMMATION_STATUS.MANUAL_CORRECTION]: [
    CONSOMMATION_ROW_ACTION.EDIT_CORRECTION,
    CONSOMMATION_ROW_ACTION.RESTORE_API_VALUE,
  ],
  [CONSOMMATION_STATUS.CONFLICT]: [],
};

export function buildRowActions(
  status: ConsommationStatus,
  distributor: string,
  { isConnectedDistributor, canWrite, canDelete }: ConsommationRowActionContext,
): ConsommationRowAction[] {
  const kinds = isConnectedDistributor
    ? CONNECTED_DISTRIBUTOR_ACTIONS[status]
    : NO_CONNECTED_DISTRIBUTOR_ACTIONS;

  return kinds
    .map((kind) => ({ kind, config: ROW_ACTION_CONFIG[kind] }))
    .filter(({ config }) => (config.requires === 'delete' ? canDelete : canWrite))
    .map(({ kind, config }) => ({
      kind,
      label: config.label(distributor),
      icon: config.icon,
    }));
}
