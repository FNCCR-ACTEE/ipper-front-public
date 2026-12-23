import type { SelectOption } from '@shared/components/forms/select-input/select-input.component';
import { DISTRIBUTOR, Distributor } from '@domains/consentements/consentements.models';
import { ConsommationFormData } from '@shared/modals/consommation-creation/consommation-creation-form.types';
import { getPreviousPeriod } from '@shared/tools/tools';
import { CONSOMMATION_STATUS, ConsommationResponse } from './consommations-pdl-types';

const FIRST_YEAR = 2021;

const DISTRIBUTOR_LABEL: Record<Distributor, string> = {
  [DISTRIBUTOR.ENEDIS]: 'Enedis',
  [DISTRIBUTOR.GRDF]: 'GRDF',
};

export function distributorLabel(distributor: Distributor): string {
  return DISTRIBUTOR_LABEL[distributor];
}

export function previousCorrectionValue(item: ConsommationResponse): number | null {
  if (item.statut !== CONSOMMATION_STATUS.API) {
    return null;
  }
  return item.consommation;
}

export const CONSOMMATION_FORM_DATA_EMPTY: ConsommationFormData = {
  annee: null,
  mois: null,
  consommation: null,
  coutTTC: null,
};

export function consommationFormPrefill(
  item: ConsommationResponse,
): ConsommationFormData {
  return {
    annee: item.annee,
    mois: item.mois,
    consommation: item.consommation,
    coutTTC: item.cout,
  };
}

export function defaultCreatePrefill(): ConsommationFormData {
  const { annee, mois } = getPreviousPeriod();
  return { ...CONSOMMATION_FORM_DATA_EMPTY, annee, mois };
}

export function consommationPdlYearOptions(): SelectOption[] {
  const current = new Date().getFullYear();
  const opts: SelectOption[] = [];
  for (let y = current; y >= FIRST_YEAR; y--) {
    opts.push({ label: `${y}`, value: y });
  }
  return opts;
}

export const MONTH_OPTIONS: SelectOption[] = Array.from({ length: 12 }, (_, i) => {
  const label = new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(
    new Date(2000, i, 1),
  );
  return { label: label.charAt(0).toUpperCase() + label.slice(1), value: i + 1 };
});

export const CONSOMMATION_ROLLING_MONTHS = 36;

export interface ConsommationPeriod {
  annee: number;
  mois: number;
}

export function periodKey({ annee, mois }: ConsommationPeriod): string {
  return `${annee}-${mois}`;
}

export function comparePeriodsDesc(a: ConsommationPeriod, b: ConsommationPeriod): number {
  return b.annee - a.annee || b.mois - a.mois;
}

export function rollingPeriods(
  count = CONSOMMATION_ROLLING_MONTHS,
  ref = new Date(),
): ConsommationPeriod[] {
  const { annee, mois } = getPreviousPeriod(ref);
  const periods: ConsommationPeriod[] = [];
  let index = annee * 12 + (mois - 1);
  for (let i = 0; i < count; i++, index--) {
    periods.push({ annee: Math.floor(index / 12), mois: (index % 12) + 1 });
  }
  return periods;
}

export function missingPeriods(
  items: ConsommationPeriod[],
  referencePeriods: ConsommationPeriod[],
): ConsommationPeriod[] {
  const existing = new Set(items.map(periodKey));
  return referencePeriods.filter((period) => !existing.has(periodKey(period)));
}
