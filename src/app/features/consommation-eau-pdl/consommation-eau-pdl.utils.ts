import { ConsommationEauAnnee } from '@domains/consommations-eau/consommations-eau.models';
import {
  getChartYearStyle,
  svgDataUri,
} from '@features/consommation-pdl/model/chart-year.styles';
import { ComboChartData } from '@shared/components/combo-chart/combo-chart.component';
import { formatShortDate } from '@shared/tools/tools';

export interface WaterHistoryRow {
  annee: number;
  id: string;
  volume: number;
  volumeLabel: string;
  detail: string;
}

export type WaterYearSave =
  | { kind: 'none' }
  | { kind: 'invalid' }
  | { kind: 'correct'; id: string; volume: number };

const VOLUME_FORMATTER = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

export function formatWaterVolume(volume: number): string {
  return VOLUME_FORMATTER.format(volume);
}

export function entryDetailLabel(item: ConsommationEauAnnee): string {
  const parts = [
    item.saisieUserName ? `Saisi par ${item.saisieUserName}` : 'Saisi',
    formatShortDate(item.saisieAt),
  ];
  return parts.filter((part) => part !== null).join(' · ');
}

export function minutesBetween(from: Date, to: Date): number {
  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / 60_000));
}

export function deleteYearsModalTitle(count: number): string {
  return count === 1 ? 'Supprimer 1 année' : `Supprimer ${count} années`;
}

export function deleteYearsModalMessage(years: readonly number[]): string {
  const sorted = [...years].sort((a, b) => a - b).join(', ');
  return years.length === 1
    ? `La consommation de ${sorted} sera supprimée. Cette action est irréversible.`
    : `Les consommations de ${sorted} seront supprimées. Cette action est irréversible.`;
}

export function deletedYearsMessage(count: number): string {
  return count === 1
    ? 'L’année a bien été supprimée.'
    : `${count} années ont bien été supprimées.`;
}

export function toWaterHistoryRows(
  items: readonly ConsommationEauAnnee[],
): WaterHistoryRow[] {
  return items
    .flatMap((item) =>
      item.id === null || item.volume === null
        ? []
        : [
            {
              annee: item.annee,
              id: item.id,
              volume: item.volume,
              volumeLabel: formatWaterVolume(item.volume),
              detail: entryDetailLabel(item),
            },
          ],
    )
    .sort((a, b) => b.annee - a.annee);
}

export function toWaterAnnualChartData(
  items: readonly ConsommationEauAnnee[],
): ComboChartData[] {
  return [...items]
    .sort((a, b) => a.annee - b.annee)
    .map((item) => ({
      category: String(item.annee),
      barSerie: item.volume,
      lineSerie: 0,
      barItemColor: getChartYearStyle(item.annee).colorToken,
    }));
}

export function toWaterChartEmptyYears(items: readonly ConsommationEauAnnee[]): string[] {
  return items.filter((item) => item.volume === null).map((item) => String(item.annee));
}

export function parseWaterVolume(raw: string): number | null | undefined {
  const normalized = raw.replace(/\s/g, '').replace(',', '.');
  if (normalized === '') {
    return null;
  }
  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return undefined;
  }
  return Number(normalized);
}

export function resolveWaterYearSave(row: WaterHistoryRow, raw: string): WaterYearSave {
  const volume = parseWaterVolume(raw);
  if (volume === undefined) {
    return { kind: 'invalid' };
  }
  if (volume === null || volume === row.volume) {
    return { kind: 'none' };
  }
  return { kind: 'correct', id: row.id, volume };
}

function cssToken(token: string): string {
  return window.getComputedStyle(document.body).getPropertyValue(`--${token}`).trim();
}

export function formatWaterChartTooltip(
  params: unknown,
  items: readonly ConsommationEauAnnee[],
  unit: string,
): string {
  const series = params as { name?: string; seriesIndex?: number }[];
  const bar = series.find((entry) => entry.seriesIndex === 0);
  if (!bar?.name) {
    return '';
  }
  const year = Number(bar.name);
  const item = items.find((entry) => entry.annee === year);
  if (!item) {
    return '';
  }
  const headline =
    item.volume === null
      ? `${year} : aucune consommation enregistrée`
      : `${year} : ${formatWaterVolume(item.volume)} ${unit}`;
  const yearStyle = getChartYearStyle(year);
  const markerUri = svgDataUri(yearStyle.marker(cssToken(yearStyle.colorToken)));
  return `<div style="display:flex;align-items:center;gap:4px;">
<img src="${markerUri}" width="12" height="12" alt="" />
<span style="font-family:Marianne,sans-serif;font-weight:700;font-size:12px;line-height:1.4;color:${cssToken('text-contrast')};">${headline}</span>
</div>`;
}
