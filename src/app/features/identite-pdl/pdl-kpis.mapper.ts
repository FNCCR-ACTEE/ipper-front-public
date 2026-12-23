import {
  PdlKpiAnneeCourante,
  PdlKpiDernierReleve,
  PdlKpiResponse,
} from '@shared/types/pdl-kpi.types';
import {
  displayUnit,
  equivalenceUnit,
  isEquivalenceExcluded,
  kwhEquivalenceTooltip,
} from '@shared/tools/kwh-equivalence.utils';
import {
  PdlKpiCardViewModel,
  PdlKpiEquivalenceViewModel,
  PdlKpisViewModel,
} from './models/pdl-kpis.model';

const DATE_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
};

export interface PdlKpiBuildContext {
  isLivraisonHistory: boolean;
  typeEnergie: string;
  energieLabel: string;
  /**
   * Facteur du référentiel pour l'unité du PDL. Sert à calculer la ligne kWh.
   * `null` : facteur absent. `undefined` : référentiel indisponible.
   */
  coefficient?: number | null;
  /** L'appel du référentiel a échoué. Distinct d'un facteur absent. */
  referentialUnavailable?: boolean;
}

interface PdlKpiLabels {
  currentYearCardTitle: string;
  lastRecordCardTitle: string;
}

function getPdlKpiLabels(isLivraisonHistory: boolean, year: number): PdlKpiLabels {
  if (isLivraisonHistory) {
    return {
      currentYearCardTitle: `Livraison ${year}`,
      lastRecordCardTitle: 'Dernière livraison',
    };
  }

  return {
    currentYearCardTitle: `Consommation ${year}`,
    lastRecordCardTitle: 'Dernier relevé',
  };
}

function capitalize(value: string): string {
  return value.length > 0 ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function formatIsoDate(isoDate: string, locale: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, DATE_FORMAT_OPTIONS).format(
    new Date(year, (month ?? 1) - 1, day ?? 1),
  );
}

function canShowEquivalence(context: PdlKpiBuildContext, unit: string): boolean {
  return (
    !isEquivalenceExcluded(context.typeEnergie, unit, context.isLivraisonHistory) &&
    context.coefficient != null
  );
}

function referentialBlocksEquivalence(
  context: PdlKpiBuildContext,
  unit: string,
): boolean {
  return (
    context.referentialUnavailable === true &&
    context.coefficient == null &&
    !isEquivalenceExcluded(context.typeEnergie, unit, context.isLivraisonHistory)
  );
}

function buildEquivalence(
  context: PdlKpiBuildContext,
  quantite: number,
  unit: string,
): PdlKpiEquivalenceViewModel | undefined {
  const rate = context.coefficient ?? null;
  if (rate == null || !canShowEquivalence(context, unit)) {
    return undefined;
  }

  return {
    value: quantite * rate,
    unit: equivalenceUnit(context.typeEnergie, unit),
    tooltip: kwhEquivalenceTooltip(context.typeEnergie, unit, rate, context.energieLabel),
  };
}

function lastRecordDate(
  dernierReleve: PdlKpiDernierReleve,
  context: PdlKpiBuildContext,
  locale: string,
): string {
  if (context.isLivraisonHistory && dernierReleve.dateLivraison) {
    return `Le ${formatIsoDate(dernierReleve.dateLivraison, locale)}`;
  }
  return capitalize(dernierReleve.libelle);
}

function buildAnneeCouranteCard(
  anneeCourante: PdlKpiAnneeCourante,
  labels: PdlKpiLabels,
  context: PdlKpiBuildContext,
  locale: string,
): PdlKpiCardViewModel {
  const equivalence = buildEquivalence(
    context,
    anneeCourante.quantite,
    anneeCourante.unite,
  );

  return {
    id: 'consumption',
    title: labels.currentYearCardTitle,
    value: anneeCourante.quantite,
    unit: displayUnit(context.typeEnergie, anneeCourante.unite),
    footer: `depuis le ${formatIsoDate(anneeCourante.couverture.du, locale)}`,
    equivalence,
  };
}

function buildDernierReleveCard(
  dernierReleve: PdlKpiDernierReleve,
  labels: PdlKpiLabels,
  context: PdlKpiBuildContext,
  locale: string,
): PdlKpiCardViewModel {
  const equivalence = buildEquivalence(
    context,
    dernierReleve.quantite,
    dernierReleve.unite,
  );

  return {
    id: 'last-reading',
    title: labels.lastRecordCardTitle,
    value: dernierReleve.quantite,
    unit: displayUnit(context.typeEnergie, dernierReleve.unite),
    footer: lastRecordDate(dernierReleve, context, locale),
    equivalence,
  };
}

export function buildPdlKpis(
  response: PdlKpiResponse,
  context: PdlKpiBuildContext,
  locale: string,
): PdlKpisViewModel {
  const { anneeCourante, dernierReleve } = response;
  const year = anneeCourante?.couverture
    ? Number(anneeCourante.couverture.du.slice(0, 4))
    : (dernierReleve?.annee ?? new Date().getFullYear());

  if (!anneeCourante && !dernierReleve) {
    return {
      cards: [],
      isLoading: false,
      currentYear: year,
      hasError: false,
      equivalenceUnavailable: false,
    };
  }

  const labels = getPdlKpiLabels(context.isLivraisonHistory, year);
  const cards: PdlKpiCardViewModel[] = [];
  let equivalenceUnavailable = false;

  if (anneeCourante) {
    equivalenceUnavailable ||= referentialBlocksEquivalence(context, anneeCourante.unite);
    cards.push(buildAnneeCouranteCard(anneeCourante, labels, context, locale));
  }
  if (dernierReleve) {
    equivalenceUnavailable ||= referentialBlocksEquivalence(context, dernierReleve.unite);
    cards.push(buildDernierReleveCard(dernierReleve, labels, context, locale));
  }

  return {
    cards,
    isLoading: false,
    currentYear: year,
    hasError: false,
    equivalenceUnavailable,
  };
}
