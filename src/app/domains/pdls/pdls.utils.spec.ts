import { describe, expect, it } from 'vitest';
import { DISTRIBUTOR, Distributor } from '@domains/consentements/consentements.models';
import { FilterCategoryType, SortDirection } from '@shared/types/filter-sort.types';
import { HISTORY_TYPE } from './models/history-type.model';
import { TYPE_DISTRIBUTION } from './models/pdl-type-distribution.model';
import { PointDeLivraison } from './models/pdls.model';
import {
  buildSortedPdlDataTable,
  getPdlHistoryType,
  hasConnectedDistributor,
  isEclairagePublic,
  isOrphanPdl,
  isWaterMeter,
  mapPdlToTableRow,
  matchesPdlSearch,
  PDL_RATTACHEMENT_MISSING_LABEL,
} from './pdls.utils';
import { TypeEnergie } from './models/pdl-type-energie.model';

const pdl = (distributeur: Distributor | null, estCommunicant = true): PointDeLivraison =>
  ({ distributeur, estCommunicant }) as PointDeLivraison;

describe('pdls.utils', () => {
  describe('isEclairagePublic and isOrphanPdl', () => {
    const withRattachement = (
      typeRattachement: PointDeLivraison['typeRattachement'],
      siteCount: number,
    ): PointDeLivraison =>
      ({
        typeRattachement,
        distribution: {
          items: Array.from({ length: siteCount }, (_, index) => ({
            siteId: `site-${index}`,
          })),
        },
      }) as PointDeLivraison;

    it('should recognize a public lighting PDL', () => {
      expect(isEclairagePublic(withRattachement('armoire_eclairage', 0))).toBe(true);
      expect(isEclairagePublic(withRattachement('sites_batiments', 1))).toBe(false);
    });

    it('should consider a sites and buildings PDL without site as orphan', () => {
      expect(isOrphanPdl(withRattachement('sites_batiments', 0))).toBe(true);
      expect(isOrphanPdl(withRattachement('sites_batiments', 1))).toBe(false);
    });

    it('should never consider a public lighting PDL as orphan', () => {
      expect(isOrphanPdl(withRattachement('armoire_eclairage', 0))).toBe(false);
    });
  });

  describe('hasConnectedDistributor', () => {
    it('should be connected when the back reports a distributor', () => {
      expect(hasConnectedDistributor(pdl(DISTRIBUTOR.ENEDIS, false))).toBe(true);
    });

    it('should not be connected without distributor, even for a communicating meter', () => {
      expect(hasConnectedDistributor(pdl(null, true))).toBe(false);
    });
  });

  describe('isWaterMeter', () => {
    const typeEnergie = (typeReseau: string): TypeEnergie =>
      ({ code: 'x', typeReseau }) as TypeEnergie;

    it('should recognise the water network type', () => {
      expect(isWaterMeter(typeEnergie(TYPE_DISTRIBUTION.EAU))).toBe(true);
    });

    it('should not recognise an energy network or an unknown type', () => {
      expect(isWaterMeter(typeEnergie(TYPE_DISTRIBUTION.HORS_RESEAU))).toBe(false);
      expect(isWaterMeter(typeEnergie(TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION))).toBe(
        false,
      );
      expect(isWaterMeter(undefined)).toBe(false);
    });
  });

  describe('getPdlHistoryType', () => {
    it('should use the telemetering history on a distribution network with a connected distributor', () => {
      expect(getPdlHistoryType(TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION, true)).toBe(
        HISTORY_TYPE.TELERELEVE,
      );
    });

    it('should use the consumption history on a distribution network without connected distributor', () => {
      expect(getPdlHistoryType(TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION, false)).toBe(
        HISTORY_TYPE.CONSOMMATION,
      );
    });

    it('should use the delivery history off the distribution network', () => {
      expect(getPdlHistoryType(TYPE_DISTRIBUTION.HORS_RESEAU, true)).toBe(
        HISTORY_TYPE.LIVRAISON,
      );
    });
  });

  describe('rattachement and search', () => {
    const row = (overrides: Partial<PointDeLivraison>) =>
      mapPdlToTableRow(
        {
          id: 'uuid-1',
          typeEnergie: 'electricite',
          pdlIdentifier: '30001796984178',
          customIdentifier: null,
          typeRattachement: 'sites_batiments',
          armoire: null,
          distribution: { items: [] },
          ...overrides,
        } as unknown as PointDeLivraison,
        [],
      );
    const armoireRow = (nom: string | null) =>
      row({
        typeRattachement: 'armoire_eclairage',
        armoire: { id: 'a', nom, adressePrincipale: null },
      });

    it('should show the armoire name of a public lighting PDL', () => {
      expect(armoireRow('Armoire du port')).toMatchObject({
        typeRattachementLabel: 'Éclairage public',
        rattachementLabel: 'Armoire du port',
        isRattachementMissing: false,
      });
    });

    it.each([
      ['an armoire without name', armoireRow(null)],
      ['no armoire', row({ typeRattachement: 'armoire_eclairage' })],
      ['no site', row({})],
    ])('should flag the attachment as missing with %s', (_, pdl) => {
      expect(pdl).toMatchObject({
        rattachementLabel: PDL_RATTACHEMENT_MISSING_LABEL,
        isRattachementMissing: true,
      });
    });

    it('should search the armoire name, ignoring case, accents and outer spaces', () => {
      const pdl = armoireRow('Armoire République');
      expect(matchesPdlSearch(pdl, ' republique ')).toBe(true);
      expect(matchesPdlSearch(pdl, 'mairie')).toBe(false);
    });

    it('should keep every PDL when the search is blank', () => {
      expect(matchesPdlSearch(row({ pdlIdentifier: '' }), '  ')).toBe(true);
    });

    it('should not match what the export cannot match', () => {
      expect(matchesPdlSearch(row({}), 'manquant')).toBe(false);
      expect(matchesPdlSearch(row({}), 'uuid-1')).toBe(false);
    });
  });

  describe('buildSortedPdlDataTable', () => {
    const siteColumn = {
      label: 'Rattachement',
      fieldKey: 'rattachementLabel',
      type: FilterCategoryType.SELECT,
    };

    const pdlWithSites = (id: string, siteNames: string[]): PointDeLivraison =>
      ({
        id,
        typeEnergie: 'electricite',
        pdlIdentifier: id,
        customIdentifier: '',
        distribution: {
          items: siteNames.map((siteName, index) => ({
            siteId: `${id}-${index}`,
            siteName,
            percentage: 100,
            batiments: [],
          })),
        },
      }) as unknown as PointDeLivraison;

    it('should group PDLs attached to no site when sorting the site column', () => {
      const rows = buildSortedPdlDataTable(
        [
          pdlWithSites('mairie', ['Mairie']),
          pdlWithSites('orphan-b', []),
          pdlWithSites('zoo', ['Zoo']),
          pdlWithSites('orphan-a', []),
          pdlWithSites('multi', ['Atelier', 'Gymnase']),
        ],
        [],
        [
          {
            id: 'site',
            category: 'Rattachement',
            direction: SortDirection.ASC,
            order: 0,
          },
        ],
        { columns: [siteColumn] },
      );

      const ids = rows.map((row) => row.id);
      const orphanIndexes = ids
        .map((id, index) => (id.startsWith('orphan') ? index : -1))
        .filter((index) => index >= 0);

      expect(rows.find((row) => row.id === 'orphan-a')?.rattachementLabel).toBe(
        PDL_RATTACHEMENT_MISSING_LABEL,
      );
      expect(rows.find((row) => row.id === 'mairie')?.rattachementLabel).toBe('Mairie');
      expect(rows.find((row) => row.id === 'multi')?.rattachementLabel).toBe(
        'Atelier,Gymnase',
      );
      expect(orphanIndexes[1] - orphanIndexes[0]).toBe(1);
    });
  });
});
