import { NiveauHpe } from '@domains/batiment/batiment.model';
import { BatimentListPerSite } from '@domains/batiment/batiment.model';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { Site } from '@domains/sites/sites.models';
import { SiteTableRow } from '@features/site-table/site-table.model';
import { Tools } from '@shared/tools/tools';
import { UsagesUtils } from '@shared/tools/usages.utils';
import {
  FilterCondition,
  FilterSortConfig,
  SortCondition,
  SortDirection,
} from '@shared/types/filter-sort.types';
import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import uniqBy from 'lodash/uniqBy';

interface SiteTableState {
  filters: FilterCondition[];
  sorts: SortCondition[];
  searchQuery: string;
  filterSortConfig: FilterSortConfig;
  expandedSites: Set<string>;
}

export const initialSortingCondition: SortCondition = {
  id: 'simple',
  category: 'Sites',
  direction: SortDirection.ASC,
  order: 0,
};

export function createInitialSiteTableState(
  columns: FilterSortConfig['columns'],
): SiteTableState {
  return {
    filters: [],
    sorts: [initialSortingCondition],
    searchQuery: '',
    expandedSites: new Set(),
    filterSortConfig: {
      columns,
    },
  };
}

export function mapSiteToTableRow(site: Site, expandedSites: Set<string>): SiteTableRow {
  const adresseResolue = AdressesUtils.resolveAdresse(site);

  return {
    id: site.id,
    nom: site.nom,
    commune: AdressesUtils.formatCommuneResolue(adresseResolue),
    adresse: AdressesUtils.formatRueResolue(adresseResolue),
    adresseManquante: adresseResolue === null,
    notLocated: site.estNonLocalise,
    usage: site.usagePrincipal,
    niveauHpe: site.niveauHpe ?? NiveauHpe.NonRenseigne,
    surface: site.surfaceTotale,
    consommation: null,
    verified: site.estVerifie ? 'verified' : site.estIncomplet ? 'missing' : 'pending',
    isExpanded: expandedSites.has(site.id),
    isSubRow: false,
    op: site.opId,
  };
}

export function mapSitesToTableRows(
  sites: Site[],
  expandedSites: Set<string>,
): SiteTableRow[] {
  return sites.map((site) => mapSiteToTableRow(site, expandedSites));
}

export function filterSortColumnsToTableHeaders(
  columns: FilterSortConfig['columns'],
): ActeeDataTableHeaderConfiguration[] {
  return columns.map((column) => ({ title: column.label }));
}

export function buildBatimentRowsBySiteId(
  expandedBatiments: BatimentListPerSite[],
  allSites: Site[],
): Record<string, SiteTableRow[]> {
  const batimentsBySiteId: Record<string, SiteTableRow[]> = {};

  expandedBatiments.forEach((batiments) => {
    const opId = allSites.find((s) => s.id === batiments.id)?.opId || '';
    batimentsBySiteId[batiments.id] = Tools.sortByName(
      uniqBy(
        batiments.batiments.map((batiment) => {
          const adresseResolue = AdressesUtils.resolveAdresse(batiment);
          return {
            id: batiment.id,
            nom: batiment.nom || '',
            commune: AdressesUtils.formatCommuneResolue(adresseResolue),
            adresse: AdressesUtils.formatRueResolue(adresseResolue),
            adresseManquante: adresseResolue === null,
            notLocated: false,
            usage: batiment.usagePrincipal || '',
            niveauHpe: batiment.hpe?.niveauHpe ?? NiveauHpe.NonRenseigne,
            surface: batiment.surfacePlancher || 0,
            consommation: null,
            isSubRow: true,
            isExpanded: false,
            op: opId,
            siteId: batiment.siteId,
          };
        }),
        'id',
      ),
    );
  });

  return batimentsBySiteId;
}

export function filterMappedSitesBySearch(
  mappedSites: SiteTableRow[],
  allSites: Site[],
  query: string,
): SiteTableRow[] {
  if (!query) {
    return mappedSites;
  }

  const lowerQuery = query.toLowerCase();
  return mappedSites.filter((row) => {
    const pdlIdentifiers =
      allSites
        .find((s) => s.id === row.id)
        ?.pdls?.map((pdl) => pdl.pdlIdentifier.toLowerCase()) ?? [];

    return (
      Tools.valueIncludesTerm(row.adresse ?? '', query) ||
      Tools.valueIncludesTerm(row.commune ?? '', query) ||
      Tools.valueIncludesTerm(row.nom ?? '', query) ||
      Tools.valueIncludesTerm(`${row.surface}`, query) ||
      Tools.valueIncludesTerm(UsagesUtils.getUsageLabel(row.usage ?? '') ?? '', query) ||
      pdlIdentifiers.some((id) => id.includes(lowerQuery))
    );
  });
}
