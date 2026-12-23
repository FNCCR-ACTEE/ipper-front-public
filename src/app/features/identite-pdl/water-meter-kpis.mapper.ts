import { ConsommationEauKpiResponse } from '@domains/consommations-eau/consommations-eau.models';
import { formatShortDate } from '@shared/tools/tools';
import { getUnitLabel } from '@shared/tools/units.utils';
import { PdlKpiCardViewModel, PdlKpisViewModel } from './models/pdl-kpis.model';

function formatCalendarDate(isoDate: string): string | null {
  return formatShortDate(`${isoDate}T00:00:00`);
}

export function buildWaterMeterKpis(
  response: ConsommationEauKpiResponse,
  locale: string,
  fallbackYear = new Date().getFullYear(),
): PdlKpisViewModel {
  const { anneeDerniereConsommation, derniereDonnee } = response;
  const cards: PdlKpiCardViewModel[] = [];

  if (anneeDerniereConsommation) {
    cards.push({
      id: 'consumption',
      title: `Consommation ${anneeDerniereConsommation.annee}`,
      value: anneeDerniereConsommation.quantite,
      displayValue: `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(anneeDerniereConsommation.quantite)} ${getUnitLabel(anneeDerniereConsommation.unite)}`,
      unit: '',
      footer: `du ${formatCalendarDate(anneeDerniereConsommation.du)} au ${formatCalendarDate(anneeDerniereConsommation.au)}`,
    });
  }

  if (derniereDonnee) {
    cards.push({
      id: 'last-reading',
      title: 'Dernière donnée',
      value: derniereDonnee.annee,
      displayValue: String(derniereDonnee.annee),
      unit: '',
      footer: derniereDonnee.saisieAt
        ? `Saisie annuelle réalisée le ${formatShortDate(derniereDonnee.saisieAt)}`
        : 'Saisie annuelle',
    });
  }

  return {
    cards,
    isLoading: false,
    currentYear:
      anneeDerniereConsommation?.annee ?? derniereDonnee?.annee ?? fallbackYear,
    hasError: false,
    equivalenceUnavailable: false,
  };
}
