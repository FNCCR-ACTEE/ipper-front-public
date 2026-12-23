import { Tools } from '@shared/tools/tools';
import { applySorts } from '@shared/tools/filter-sort.utils';
import { FilterSortConfig, SortCondition } from '@shared/types/filter-sort.types';
import {
  PdlDataStatus,
  PdlTableRow,
  PointDeLivraison,
  SiteDistribution,
} from './models/pdls.model';
import { TYPE_ENERGIES_ORDER } from './models/type_energies_order.model';
import { TYPE_DISTRIBUTION } from './models/pdl-type-distribution.model';
import { HistoryType } from './models/history-type.model';
import { TypeEnergie } from './models/pdl-type-energie.model';
import {
  TYPE_RATTACHEMENT,
  TYPE_RATTACHEMENT_LABELS,
} from './models/pdl-type-rattachement.model';

export function sortByTypeEnergie(typeEnergieA: string, typeEnergieB: string): number {
  const indexA = TYPE_ENERGIES_ORDER.indexOf(typeEnergieA);
  const indexB = TYPE_ENERGIES_ORDER.indexOf(typeEnergieB);
  const orderA = indexA === -1 ? TYPE_ENERGIES_ORDER.length : indexA;
  const orderB = indexB === -1 ? TYPE_ENERGIES_ORDER.length : indexB;
  return orderA - orderB;
}

export function isEclairagePublic(pdl: PointDeLivraison): boolean {
  return pdl.typeRattachement === TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE;
}

export function isOrphanPdl(pdl: PointDeLivraison): boolean {
  const items = pdl.distribution?.items;
  return !isEclairagePublic(pdl) && !!items && items.length === 0;
}

export function hasConnectedDistributor(pdl: PointDeLivraison): boolean {
  return pdl.distributeur !== null;
}

export function getPdlHistoryType(
  typeReseau: string,
  isConnectedDistributor: boolean,
): HistoryType {
  if (typeReseau === TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION) {
    return isConnectedDistributor ? 'telereleve' : 'consommation';
  }
  return 'livraison';
}

export function getPdlTypeEnergieInfo(
  pdl: PointDeLivraison,
  typeEnergies: TypeEnergie[],
): TypeEnergie {
  return typeEnergies.find((te) => te.code === pdl.typeEnergie) as TypeEnergie;
}

export function getSiteDistributionPercentage(distribution: SiteDistribution): number {
  return distribution.percentage !== null
    ? distribution.percentage
    : distribution.batiments.reduce(
        (total, batiment) => total + (batiment.percentage ?? 0),
        0,
      );
}

export function getPdlDistributionTotalPercentage(sites: SiteDistribution[]): number {
  return Tools.roundPercentageTotal(
    sites.reduce((total, site) => total + getSiteDistributionPercentage(site), 0),
  );
}

export function formatPdlSitesRepartitionTooltip(sites: SiteDistribution[]): string {
  return sites
    .map((site) => `${site.siteName}: ${getSiteDistributionPercentage(site)}%`)
    .join('<br>');
}

export function getPdlSiteAffectationPercentage(
  pdl: PointDeLivraison,
  siteId: string,
): number | null {
  const distribution = pdl.distribution?.items.find((item) => item.siteId === siteId);
  if (!distribution) {
    return null;
  }
  return getSiteDistributionPercentage(distribution);
}

export function isReseauDistribution(
  typeEnergieCode: string,
  typesEnergie: TypeEnergie[],
): boolean {
  const typeEnergie = typesEnergie.find((type) => type.code === typeEnergieCode);
  return typeEnergie?.typeReseau === TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION;
}

export function isHorsReseau(
  typeEnergieCode: string,
  typesEnergie: TypeEnergie[],
): boolean {
  const typeEnergie = typesEnergie.find((type) => type.code === typeEnergieCode);
  return typeEnergie?.typeReseau === TYPE_DISTRIBUTION.HORS_RESEAU;
}

export function isWaterMeter(typeEnergie: TypeEnergie | null | undefined): boolean {
  return typeEnergie?.typeReseau === TYPE_DISTRIBUTION.EAU;
}

export function getPdlCustomIdentifierStatus(
  typeEnergieCode: string,
  customIdentifier: string | null,
  energyTypes: TypeEnergie[],
): PdlDataStatus {
  if (isHorsReseau(typeEnergieCode, energyTypes)) {
    return customIdentifier ? PdlDataStatus.OK : PdlDataStatus.MISSING_MANDATORY;
  }
  return customIdentifier ? PdlDataStatus.OK : PdlDataStatus.MISSING_OPTIONAL;
}

export function getPdlIdentifierStatus(
  typeEnergieCode: string,
  pdlIdentifier: string,
  energyTypes: TypeEnergie[],
): PdlDataStatus {
  if (isReseauDistribution(typeEnergieCode, energyTypes)) {
    return pdlIdentifier ? PdlDataStatus.OK : PdlDataStatus.MISSING_MANDATORY;
  }
  return pdlIdentifier ? PdlDataStatus.OK : PdlDataStatus.MISSING_OPTIONAL;
}

const PERCENTAGE_DECIMALS_FACTOR = 100;

function roundPercentagesPreservingTotal(
  percentages: (number | null)[],
): (number | null)[] {
  const scaled = percentages.map(
    (percentage) => (percentage ?? 0) * PERCENTAGE_DECIMALS_FACTOR,
  );
  const floored = scaled.map((value) => Math.floor(value));
  const target = Math.round(scaled.reduce((total, value) => total + value, 0));

  let remainder = target - floored.reduce((total, value) => total + value, 0);
  const byBiggestRemainder = scaled
    .map((value, index) => ({ index, fraction: value - floored[index] }))
    .sort((a, b) => b.fraction - a.fraction);

  for (const { index } of byBiggestRemainder) {
    if (remainder <= 0) {
      break;
    }
    floored[index] += 1;
    remainder -= 1;
  }

  return percentages.map((percentage, index) =>
    percentage === null ? null : floored[index] / PERCENTAGE_DECIMALS_FACTOR,
  );
}

export function getPdlWithRoundedDistribution(
  pdlList: PointDeLivraison[],
): PointDeLivraison[] {
  return pdlList.map((pdl) => {
    const roundedItemPercentages = roundPercentagesPreservingTotal(
      pdl.distribution.items.map((item) => item.percentage),
    );

    return {
      ...pdl,
      distribution: {
        items: pdl.distribution.items.map((item, itemIndex) => {
          const roundedBatimentPercentages = roundPercentagesPreservingTotal(
            item.batiments.map((batiment) => batiment.percentage),
          );

          return {
            ...item,
            percentage: roundedItemPercentages[itemIndex],
            batiments: item.batiments.map((batiment, batimentIndex) => ({
              ...batiment,
              percentage: roundedBatimentPercentages[batimentIndex],
            })),
          };
        }),
      },
    };
  });
}

export const PDL_RATTACHEMENT_MISSING_LABEL = 'Manquant';

function getPdlRattachementNames(pdl: PointDeLivraison): string[] {
  const names = isEclairagePublic(pdl)
    ? [pdl.armoire?.nom]
    : pdl.distribution.items.map((site) => site.siteName);
  return names.filter((name): name is string => !!name);
}

export function matchesPdlSearch(pdl: PdlTableRow, query: string): boolean {
  const term = query.trim();
  if (!term) {
    return true;
  }
  return [
    pdl.energieLabel,
    pdl.pdlIdentifier,
    pdl.customIdentifier,
    ...getPdlRattachementNames(pdl),
  ].some((value) => !!value && Tools.valueIncludesTerm(value, term));
}

export function mapPdlToTableRow(
  pdl: PointDeLivraison,
  energyTypes: TypeEnergie[],
): PdlTableRow {
  const typeEnergie = energyTypes.find((type) => type.code === pdl.typeEnergie);
  const siteNameList = pdl.distribution.items.map(
    (distribution) => distribution.siteName,
  );
  const rattachementNames = getPdlRattachementNames(pdl);

  return {
    ...pdl,
    siteNameList,
    typeRattachementLabel: TYPE_RATTACHEMENT_LABELS[pdl.typeRattachement],
    rattachementLabel: rattachementNames.join(',') || PDL_RATTACHEMENT_MISSING_LABEL,
    isRattachementMissing: rattachementNames.length === 0,
    pdlIdentifierStatus: getPdlIdentifierStatus(
      pdl.typeEnergie,
      pdl.pdlIdentifier,
      energyTypes,
    ),
    customIdentifierStatus: getPdlCustomIdentifierStatus(
      pdl.typeEnergie,
      pdl.customIdentifier,
      energyTypes,
    ),
    energieLabel: typeEnergie?.label ?? '',
    iconTypeEnergieName: typeEnergie?.iconName,
  };
}

export function mapPdlListToTableRows(
  pdlList: PointDeLivraison[],
  energyTypes: TypeEnergie[],
): PdlTableRow[] {
  return pdlList.map((pdl) => mapPdlToTableRow(pdl, energyTypes));
}

export function buildSortedPdlDataTable(
  pdlList: PointDeLivraison[] | undefined,
  energyTypes: TypeEnergie[] | undefined,
  sorts: SortCondition[],
  filterSortConfig: FilterSortConfig,
): PdlTableRow[] {
  if (!pdlList || !energyTypes) {
    return [];
  }

  const dataResult = mapPdlListToTableRows(pdlList, energyTypes);
  return applySorts(
    dataResult as unknown as Record<string, unknown>[],
    sorts,
    filterSortConfig,
  ) as unknown as PdlTableRow[];
}
