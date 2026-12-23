import {
  CONSOMMATION_REASON,
  CONSOMMATION_STATUS,
  ConsommationResponse,
  ConsommationStatus,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { REASON_LABEL } from '@domains/consommations-pdl/consommation-reasons';
import { ConsommationPeriod } from '@domains/consommations-pdl/consommations-pdl.utils';
import { ConsommationUtils } from '@shared/tools/consommation-pdl.utils';
import { formatShortDate } from '@shared/tools/tools';
import {
  buildRowActions,
  ConsommationRowActionContext,
} from './consommation-row-actions';
import { energieFinale } from './energie-finale';
import {
  ConsommationDetailLine,
  ConsommationMensuelleRow,
  ConsommationSourceTag,
  ConsommationValueLine,
  SOURCE_TAG_CONFIG,
} from './consommation-pdl.types';

const MANUAL_LABEL = 'Saisie manuelle';

export interface ConsommationRowContext extends ConsommationRowActionContext {
  unit: string;
  connectedDistributorLabel: string;
  /** Réseau de chaleur ou de froid : la colonne kWh affiche l'énergie finale. */
  displayFinalEnergy?: boolean;
  /** Gaz : la colonne « Énergie finale en kWh PCI » est renseignée. */
  showEnergieFinale?: boolean;
}

export type ConsommationMensuelleEntry =
  | { kind: 'consommation'; item: ConsommationResponse }
  | { kind: 'enAttente'; period: ConsommationPeriod };

function line(
  label: string | null,
  value: number | null,
  style: ConsommationValueLine['style'],
  unit: string,
  srPrefix: string | null = null,
): ConsommationValueLine {
  return { label, value, unit, style, srPrefix };
}

function authorLine(verb: string, user: string | null, at: string | null): string | null {
  const date = formatShortDate(at);
  if (user && date) {
    return `${verb} par ${user} · ${date}`;
  }
  if (user) {
    return `${verb} par ${user}`;
  }
  return date ? `${verb} le ${date}` : null;
}

function reasonLine(
  item: ConsommationResponse,
  distributor: string,
): ConsommationDetailLine | null {
  if (!item.motif) {
    return null;
  }
  if (item.motif === CONSOMMATION_REASON.OTHER) {
    return { text: `Motif : ${item.motifPrecision ?? 'Autre'}`, italic: true };
  }
  // Le back peut livrer un motif avant le front : on retombe sur le code brut plutot
  // que de casser le rendu de la ligne sur un `REASON_LABEL[...]` absent.
  const label = REASON_LABEL[item.motif]?.(distributor) ?? item.motif;
  return { text: `Motif : ${label}`, italic: true };
}

export function buildSourceTag(
  status: ConsommationStatus,
  distributor: string,
  isConnectedDistributor: boolean,
): ConsommationSourceTag {
  const config = SOURCE_TAG_CONFIG[status];
  return {
    label: config.label(distributor),
    tooltip: config.tooltip(distributor, isConnectedDistributor),
    badgeColor: config.badgeColor,
    icon: config.icon,
  };
}

function displayed(
  item: ConsommationResponse,
  value: number | null,
  context: ConsommationRowContext,
): number | null {
  if (!context.displayFinalEnergy || value === null) {
    return value;
  }
  if (value === item.consommationFinale) {
    return item.quantiteKwh ?? null;
  }
  return energieFinale(value, item.facteurKwh);
}

function buildValues(
  item: ConsommationResponse,
  distributor: string,
  context: ConsommationRowContext,
): ConsommationValueLine[] {
  const { unit, isConnectedDistributor } = context;
  const value = (amount: number | null): number | null =>
    displayed(item, amount, context);

  switch (item.statut) {
    case CONSOMMATION_STATUS.CONFLICT: {
      const manuelle = item.conflit?.valeurManuelle ?? item.consommation;
      const api = item.conflit?.valeurApi ?? item.consommationApi;
      return [
        line(null, value(manuelle), 'concurrente', unit, 'Valeur en conflit : '),
        line(distributor, value(api), 'concurrente', unit, 'Autre valeur en conflit : '),
      ];
    }

    case CONSOMMATION_STATUS.API: {
      if (item.consommation === null) {
        return [line(null, value(item.consommationApi), 'retenue', unit)];
      }
      return [
        line(null, value(item.consommationApi), 'retenue', unit, 'Valeur retenue : '),
        line(
          MANUAL_LABEL,
          value(item.consommation),
          'ecartee',
          unit,
          'Valeur écartée : ',
        ),
      ];
    }

    case CONSOMMATION_STATUS.MANUAL_CORRECTION:
      return [
        line(null, value(item.consommation), 'retenue', unit, 'Valeur retenue : '),
        line(
          distributor,
          value(item.consommationApi),
          'ecartee',
          unit,
          'Valeur écartée : ',
        ),
      ];

    default: {
      const retenue = line(null, value(item.consommation), 'retenue', unit);
      return isConnectedDistributor
        ? [retenue, line(distributor, null, 'absente', unit)]
        : [retenue];
    }
  }
}

function buildDetails(
  item: ConsommationResponse,
  distributor: string,
  unit: string,
): ConsommationDetailLine[] {
  switch (item.statut) {
    case CONSOMMATION_STATUS.CONFLICT: {
      const manuelle = item.conflit?.valeurManuelle ?? item.consommation;
      const api = item.conflit?.valeurApi ?? item.consommationApi;
      const author = item.saisieUserName ? ` par ${item.saisieUserName}` : '';
      const comparison =
        manuelle === null || api === null
          ? ''
          : `${ConsommationUtils.formatConsommation(api)} ${unit} ${distributor} vs ` +
            `${ConsommationUtils.formatConsommation(manuelle)} ${unit}${author}`;
      const lines: ConsommationDetailLine[] = [
        { text: 'Aucune valeur retenue', italic: false },
      ];
      if (comparison) {
        lines.push({ text: comparison, italic: true });
      }
      return lines;
    }

    case CONSOMMATION_STATUS.API: {
      if (item.consommation === null) {
        const date = formatShortDate(item.apiUpdatedAt);
        return [{ text: date ? `Télérelevé · ${date}` : 'Télérelevé', italic: false }];
      }
      return withReason(
        item,
        distributor,
        authorLine('Sélectionné', item.selectionUserName, item.selectionAt),
      );
    }

    case CONSOMMATION_STATUS.MANUAL_CORRECTION:
      return withReason(
        item,
        distributor,
        authorLine('Corrigé', item.selectionUserName, item.selectionAt),
      );

    default:
      return withReason(
        item,
        distributor,
        authorLine('Saisi', item.saisieUserName, item.saisieAt),
      );
  }
}

function withReason(
  item: ConsommationResponse,
  distributor: string,
  headline: string | null,
): ConsommationDetailLine[] {
  const lines: ConsommationDetailLine[] = headline
    ? [{ text: headline, italic: false }]
    : [];
  const reason = reasonLine(item, distributor);
  if (reason) {
    lines.push(reason);
  }
  return lines;
}

function baseRow(
  status: ConsommationStatus,
  { annee, mois }: ConsommationPeriod,
  distributor: string,
  context: ConsommationRowContext,
): Omit<ConsommationMensuelleRow, 'entity' | 'values' | 'details' | 'energieFinale'> {
  const moisLabel = ConsommationUtils.getMonthLabel(mois);
  const period = `${moisLabel} ${annee}`;

  return {
    annee,
    mois,
    moisLabel,
    status,
    isConflict: status === CONSOMMATION_STATUS.CONFLICT,
    source: buildSourceTag(status, distributor, context.isConnectedDistributor),
    actions: buildRowActions(status, distributor, context),
    resolveAriaLabel: `Résoudre le conflit de ${period}`,
    actionsAriaLabel: `Actions sur la consommation de ${period}`,
  };
}

export function buildConsommationMensuelleRow(
  entry: ConsommationMensuelleEntry,
  context: ConsommationRowContext,
): ConsommationMensuelleRow {
  const distributor = context.connectedDistributorLabel;

  if (entry.kind === 'enAttente') {
    return {
      ...baseRow(CONSOMMATION_STATUS.PENDING, entry.period, distributor, context),
      entity: null,
      values: [],
      energieFinale: null,
      details: [],
    };
  }

  const item = entry.item;

  return {
    ...baseRow(item.statut, item, distributor, context),
    entity: item,
    values: buildValues(item, distributor, context),
    energieFinale: context.showEnergieFinale ? (item.quantiteKwh ?? null) : null,
    details: buildDetails(item, distributor, context.unit),
  };
}
