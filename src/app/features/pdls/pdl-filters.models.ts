import type { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import {
  TYPE_RATTACHEMENT,
  TYPE_RATTACHEMENT_LABELS,
  TypeRattachement,
} from '@domains/pdls/models/pdl-type-rattachement.model';
import type { FilterSelectOption } from '@shared/components/filter-select/filter-select.model';
import type { IconName } from '@shared/components/icons/icon/icon-names';

export const PDL_FILTER_LABELS = {
  TYPE_ENERGIE: "Type d'énergie",
  TYPE_RATTACHEMENT: 'Type de rattachement',
} as const;

export const PDL_TYPE_RATTACHEMENT_PARAM = 'typeRattachement';

export interface PdlFiltersState {
  typeEnergie: string[];
  typeRattachement: TypeRattachement[];
}

export type PdlFilterKey = keyof PdlFiltersState;

export const ALL_PDLS_VIEW: FilterSelectOption = {
  value: 'all',
  label: 'Tous mes points de livraison',
};

export interface EnergyFilterOption {
  value: string;
  label: string;
  iconName: TypeEnergie['iconName'];
}

export interface TypeRattachementOption {
  value: TypeRattachement;
  label: string;
  iconName: IconName;
  color: string;
}

export const TYPE_RATTACHEMENT_OPTIONS: TypeRattachementOption[] = [
  {
    value: TYPE_RATTACHEMENT.SITES_BATIMENTS,
    label: TYPE_RATTACHEMENT_LABELS[TYPE_RATTACHEMENT.SITES_BATIMENTS],
    iconName: 'site',
    color: 'var(--other-sage-green-70)',
  },
  {
    value: TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE,
    label: TYPE_RATTACHEMENT_LABELS[TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE],
    iconName: 'streetlighting',
    color: 'var(--other-yellow-80)',
  },
];
