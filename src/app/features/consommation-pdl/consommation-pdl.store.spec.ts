import { vi, type Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { PdlConsommationStore } from '@domains/consommations-pdl/consommations-pdl.store';
import { ConsommationsEauResponse } from '@domains/consommations-eau/consommations-eau.models';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import {
  CONSOMMATION_ANNUAL_STATUS,
  CONSOMMATION_STATUS,
  ConsommationAnnualResponse,
  ConsommationResponse,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { DISTRIBUTOR, Distributor } from '@domains/consentements/consentements.models';
import { consommationResponseMock } from '@domains/consommations-pdl/consommations-pdl.mock';
import { PdlLivraisonsStore } from '@domains/livraisons-pdl/livraisons-pdl.store';
import {
  LIVRAISON_ANNUAL_STATUS,
  LivraisonAnnualResponse,
  LivraisonResponse,
} from '@domains/livraisons-pdl/livraisons-pdl-types';
import { OpStore } from '@domains/op/op.store';
import { PdlsStore } from '@domains/pdls/pdls.store';

import { ConsommationPdlStore } from './consommation-pdl.store';
import { EMPTY_CONSOMMATION_FILTERS } from './model/consommation-filters.model';

const NOW = new Date(2024, 5, 15, 12);

const consommation = consommationResponseMock;

const annualConsommation = (
  overrides: Partial<ConsommationAnnualResponse> = {},
): ConsommationAnnualResponse => ({
  annee: 2023,
  quantite: 100,
  statut: CONSOMMATION_ANNUAL_STATUS.FILLED,
  moisManquants: [],
  moisEnConflit: [],
  ...overrides,
});

const annualLivraison = (
  overrides: Partial<LivraisonAnnualResponse> = {},
): LivraisonAnnualResponse => ({
  annee: 2023,
  quantite: 100,
  statut: LIVRAISON_ANNUAL_STATUS.FILLED,
  nombreLivraisons: 1,
  ...overrides,
});

const livraison = (overrides: Partial<LivraisonResponse> = {}): LivraisonResponse => ({
  id: 'l1',
  pdlId: 'pdl-1',
  dateLivraison: new Date(2023, 0, 15),
  quantiteLivree: 10,
  unit: 'kwh',
  cout: null,
  stockAvantLivraison: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe('ConsommationPdlStore', () => {
  let consommationsValue: ReturnType<
    typeof signal<{ items: ConsommationResponse[] } | undefined>
  >;
  let consommationsIsLoading: ReturnType<typeof signal<boolean>>;
  let annualConsommationsValue: ReturnType<
    typeof signal<{ items: ConsommationAnnualResponse[] } | undefined>
  >;
  let annualConsommationsIsLoading: ReturnType<typeof signal<boolean>>;
  let livraisonsValue: ReturnType<
    typeof signal<{ items: LivraisonResponse[] } | undefined>
  >;
  let livraisonsIsLoading: ReturnType<typeof signal<boolean>>;
  let annualLivraisonsValue: ReturnType<
    typeof signal<{ items: LivraisonAnnualResponse[] } | undefined>
  >;
  let annualLivraisonsIsLoading: ReturnType<typeof signal<boolean>>;
  let isLivraisonHistory: ReturnType<typeof signal<boolean>>;
  let selectedPdl: ReturnType<
    typeof signal<{
      id?: string;
      unit: string;
      typeEnergie?: string;
      estCommunicant?: boolean;
      distributeur?: Distributor | null;
    } | null>
  >;
  let typeEnergieEntities: ReturnType<typeof signal<{ code: string; label: string }[]>>;
  let conversionFactor: ReturnType<
    typeof signal<(typeEnergie: string, unit: string) => number | null | undefined>
  >;
  let selectedOpId: ReturnType<typeof signal<string | null>>;
  let hasPermissions: Mock;
  let isWaterMeter: ReturnType<typeof signal<boolean>>;
  let waterHistory: ReturnType<typeof signal<ConsommationsEauResponse | undefined>>;
  let waterHistoryIsLoading: ReturnType<typeof signal<boolean>>;

  const setup = () => {
    consommationsValue = signal<{ items: ConsommationResponse[] } | undefined>(undefined);
    consommationsIsLoading = signal(false);
    annualConsommationsValue = signal<
      { items: ConsommationAnnualResponse[] } | undefined
    >(undefined);
    annualConsommationsIsLoading = signal(false);
    livraisonsValue = signal<{ items: LivraisonResponse[] } | undefined>(undefined);
    livraisonsIsLoading = signal(false);
    annualLivraisonsValue = signal<{ items: LivraisonAnnualResponse[] } | undefined>(
      undefined,
    );
    annualLivraisonsIsLoading = signal(false);
    isLivraisonHistory = signal(false);
    selectedPdl = signal<{
      id?: string;
      unit: string;
      typeEnergie?: string;
      estCommunicant?: boolean;
      distributeur?: Distributor | null;
    } | null>(null);
    typeEnergieEntities = signal<{ code: string; label: string }[]>([]);
    conversionFactor = signal(() => null);
    selectedOpId = signal<string | null>('op-1');
    hasPermissions = vi.fn().mockReturnValue(false);
    isWaterMeter = signal(false);
    waterHistory = signal<ConsommationsEauResponse | undefined>(undefined);
    waterHistoryIsLoading = signal(false);

    TestBed.configureTestingModule({
      providers: [
        ConsommationPdlStore,
        {
          provide: PdlConsommationStore,
          useValue: {
            consommationsValue,
            consommationsIsLoading,
            annualConsommationsValue,
            annualConsommationsIsLoading,
          },
        },
        {
          provide: PdlLivraisonsStore,
          useValue: {
            livraisonsValue,
            livraisonsIsLoading,
            annualLivraisonsValue,
            annualLivraisonsIsLoading,
          },
        },
        {
          provide: PdlsStore,
          useValue: {
            isLivraisonHistory,
            isSelectedPdlWaterMeter: isWaterMeter,
            selectedPdl,
            typeEnergieEntities,
            conversionFactor,
          },
        },
        {
          provide: ConsommationsEauStore,
          useValue: {
            historyValue: waterHistory,
            historyIsLoading: waterHistoryIsLoading,
          },
        },
        { provide: AuthenticationStore, useValue: { hasPermissions } },
        { provide: OpStore, useValue: { selectedOpId } },
      ],
    });

    return TestBed.inject(ConsommationPdlStore);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('isLivraison', () => {
    it('should reflect the PdlsStore.isLivraisonHistory signal', () => {
      const store = setup();
      expect(store.isLivraison()).toBe(false);

      isLivraisonHistory.set(true);
      expect(store.isLivraison()).toBe(true);
    });
  });

  describe('water meter', () => {
    const waterYear = (annee: number, volume: number | null) => ({
      annee,
      id: volume === null ? null : String(annee),
      volume,
      saisieUserName: null,
      saisieAt: null,
    });

    it('should only count the years holding a volume, zero included', () => {
      const store = setup();
      isWaterMeter.set(true);
      waterHistory.set({
        items: [waterYear(2023, 0), waterYear(2024, null), waterYear(2025, 1940)],
        total: 3,
      });

      expect(store.totalCount()).toBe(2);
      expect(store.hasEmptyHistory()).toBe(false);
    });

    it('should flag an empty history once the water history is loaded', () => {
      const store = setup();
      isWaterMeter.set(true);
      waterHistoryIsLoading.set(true);
      expect(store.isLoading()).toBe(true);
      expect(store.hasEmptyHistory()).toBe(false);

      waterHistoryIsLoading.set(false);
      expect(store.hasEmptyHistory()).toBe(true);
    });
  });

  describe('isMonthlyViewAvailable', () => {
    it('should only offer the monthly view for network energies', () => {
      const store = setup();
      expect(store.isMonthlyViewAvailable()).toBe(true);

      isLivraisonHistory.set(true);
      expect(store.isMonthlyViewAvailable()).toBe(false);
    });
  });

  describe('unitPdl', () => {
    it('should return the selected PDL unit', () => {
      const store = setup();
      selectedPdl.set({ unit: 'm³' });
      expect(store.unitPdl()).toBe('m³');
    });

    it('should return an empty string when no PDL is selected', () => {
      const store = setup();
      expect(store.unitPdl()).toBe('');
    });
  });

  describe('canWrite / canDelete', () => {
    it('should delegate canWrite to hasPermissions with the WRITE action', () => {
      const store = setup();
      hasPermissions.mockReturnValue(true);

      expect(store.canWrite()).toBe(true);
      expect(hasPermissions).toHaveBeenCalledWith(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.WRITE,
        'op-1',
      );
    });

    it('should delegate canDelete to hasPermissions with the DELETE action', () => {
      const store = setup();
      hasPermissions.mockReturnValue(true);

      expect(store.canDelete()).toBe(true);
      expect(hasPermissions).toHaveBeenCalledWith(
        PERMISSION_MODULE.ENERGIES_PDL,
        PERMISSION_ACTION.DELETE,
        'op-1',
      );
    });
  });

  describe('consommationFilters', () => {
    const items = () => [
      consommation({ id: 'a', annee: 2024, mois: 1 }),
      consommation({ id: 'b', annee: 2024, mois: 2 }),
      consommation({ id: 'c', annee: 2023, mois: 2 }),
      consommation({ id: 'd', annee: 2023, mois: 7 }),
    ];

    it('should expose every row and the full count without filters', () => {
      const store = setup();
      consommationsValue.set({ items: items() });

      expect(store.filteredConsommationRows().map((row) => row.id)).toEqual([
        'b',
        'a',
        'd',
        'c',
      ]);
      expect(store.resultCount()).toBe(4);
      expect(store.totalCount()).toBe(4);
    });

    it('should combine years (OR) and months (OR) with AND, and count the matches', () => {
      const store = setup();
      consommationsValue.set({ items: items() });

      store.setConsommationYearFilter([2023, 2024]);
      store.setConsommationMonthFilter([2]);

      expect(store.filteredConsommationRows().map((row) => row.id)).toEqual(['b', 'c']);
      expect(store.resultCount()).toBe(2);
      expect(store.totalCount()).toBe(4);
    });

    it('should keep the history non-empty while a filter hides every row', () => {
      const store = setup();
      consommationsValue.set({ items: items() });

      store.setConsommationMonthFilter([12]);

      expect(store.resultCount()).toBe(0);
      expect(store.hasEmptyHistory()).toBe(false);
    });

    it('should narrow the options of one column to the data matching the other', () => {
      const store = setup();
      consommationsValue.set({ items: items() });

      expect(store.availableConsommationYears().map((o) => o.value)).toEqual([
        2024, 2023,
      ]);
      expect(store.availableConsommationMonths().map((o) => o.label)).toEqual([
        'Janvier',
        'Février',
        'Juillet',
      ]);

      store.setConsommationYearFilter([2024]);
      expect(store.availableConsommationMonths().map((o) => o.value)).toEqual([1, 2]);

      store.setConsommationMonthFilter([7]);
      expect(store.availableConsommationYears().map((o) => o.value)).toEqual([
        2024, 2023,
      ]);
    });

    it('should filter on the source and narrow the year and month options to it', () => {
      const store = setup();
      consommationsValue.set({
        items: [
          consommation({ id: 'a', annee: 2024, mois: 1 }),
          consommation({
            id: 'b',
            annee: 2024,
            mois: 2,
            statut: CONSOMMATION_STATUS.CONFLICT,
          }),
          consommation({
            id: 'c',
            annee: 2023,
            mois: 7,
            statut: CONSOMMATION_STATUS.CONFLICT,
          }),
          consommation({ id: 'd', annee: 2022, mois: 3 }),
        ],
      });

      expect(store.availableConsommationSources().map((o) => o.value)).toEqual([
        CONSOMMATION_STATUS.CONFLICT,
        CONSOMMATION_STATUS.MANUAL,
      ]);

      store.setConsommationSourceFilter([CONSOMMATION_STATUS.CONFLICT]);

      expect(store.filteredConsommationRows().map((row) => row.id)).toEqual(['b', 'c']);
      expect(store.availableConsommationYears().map((o) => o.value)).toEqual([
        2024, 2023,
      ]);
      expect(store.availableConsommationMonths().map((o) => o.value)).toEqual([2, 7]);

      store.setConsommationYearFilter([2022]);
      expect(store.availableConsommationSources().map((o) => o.value)).toEqual([
        CONSOMMATION_STATUS.CONFLICT,
        CONSOMMATION_STATUS.MANUAL,
      ]);
      expect(store.resultCount()).toBe(0);
    });

    it('should set one column without touching the other', () => {
      const store = setup();
      store.setConsommationYearFilter([2024]);
      store.setConsommationMonthFilter([1]);

      store.setConsommationYearFilter([]);
      expect(store.consommationFilters()).toEqual({ annees: [], mois: [1], statuts: [] });

      store.setConsommationMonthFilter([2, 3]);
      expect(store.consommationFilters()).toEqual({
        annees: [],
        mois: [2, 3],
        statuts: [],
      });

      store.setConsommationSourceFilter([CONSOMMATION_STATUS.CONFLICT]);
      expect(store.consommationFilters()).toEqual({
        annees: [],
        mois: [2, 3],
        statuts: [CONSOMMATION_STATUS.CONFLICT],
      });
    });

    it('should reset the filters explicitly and when the selected PDL changes', () => {
      const store = setup();
      selectedPdl.set({ id: 'pdl-1', unit: 'kwh' });
      store.setConsommationYearFilter([2024]);

      store.resetConsommationFilters();
      expect(store.consommationFilters()).toEqual(EMPTY_CONSOMMATION_FILTERS);

      store.setConsommationMonthFilter([1]);
      store.setConsommationSourceFilter([CONSOMMATION_STATUS.MANUAL]);
      selectedPdl.set({ id: 'pdl-2', unit: 'kwh' });
      expect(store.consommationFilters()).toEqual(EMPTY_CONSOMMATION_FILTERS);
    });
  });

  describe('consommationRows', () => {
    it('should return an empty array when there are no items', () => {
      const store = setup();
      expect(store.consommationRows()).toEqual([]);
    });

    it('should sort by year descending then by month descending', () => {
      const store = setup();
      consommationsValue.set({
        items: [
          consommation({ id: 'a', annee: 2022, mois: 3 }),
          consommation({ id: 'b', annee: 2023, mois: 1 }),
          consommation({ id: 'c', annee: 2023, mois: 5 }),
        ],
      });

      expect(store.consommationRows().map((row) => row.id)).toEqual(['c', 'b', 'a']);
    });

    it('should map each item to an { id, data } configuration holding its view model', () => {
      const store = setup();
      const item = consommation({ id: 'x', annee: 2023, mois: 1 });
      consommationsValue.set({ items: [item] });

      const rows = store.consommationRows();
      expect(rows).toHaveLength(1);
      expect(rows[0].id).toBe('x');
      expect(rows[0].data.entity).toBe(item);
      expect(rows[0].data.moisLabel).toBe('Janvier');
      expect(rows[0].data.source.label).toBe('Saisie manuelle');
    });

    it('should build the view model with the unit of the selected PDL', () => {
      const store = setup();
      selectedPdl.set({ unit: 'kwh' });
      consommationsValue.set({ items: [consommation({ consommation: 1234 })] });

      expect(store.consommationRows()[0].data.values[0]).toMatchObject({
        value: 1234,
        unit: 'kWh',
        style: 'retenue',
      });
    });

    it('should spell out the missing telemetering only on a PDL with a connected distributor', () => {
      const store = setup();
      consommationsValue.set({ items: [consommation({ id: 'x', consommation: 1234 })] });
      const saisie = () =>
        store.consommationRows().find((row) => row.id === 'x')!.data.values;

      selectedPdl.set({ unit: 'kwh', distributeur: null });
      expect(saisie()).toHaveLength(1);

      selectedPdl.set({ unit: 'kwh', distributeur: DISTRIBUTOR.ENEDIS });
      expect(saisie()[1]).toMatchObject({
        label: 'Enedis',
        value: null,
        style: 'absente',
      });
    });
  });

  describe('consommationRows : périodes en attente', () => {
    const connected = { unit: 'kwh', distributeur: DISTRIBUTOR.ENEDIS };

    it('should simulate nothing on a communicating PDL without a connected distributor', () => {
      const store = setup();
      selectedPdl.set({ unit: 'kwh', estCommunicant: true, distributeur: null });
      consommationsValue.set({
        items: [consommation({ id: 'x', annee: 2023, mois: 1 })],
      });

      expect(store.consommationRows()).toHaveLength(1);
    });

    it('should fill the 36 rolling months up to the last completed one', () => {
      const store = setup();
      selectedPdl.set(connected);
      consommationsValue.set({ items: [] });

      const rows = store.consommationRows();
      expect(rows).toHaveLength(36);
      expect(rows[0].data).toMatchObject({ annee: 2024, mois: 5 });
      expect(rows.at(-1)!.data).toMatchObject({ annee: 2021, mois: 6 });
    });

    it('should skip the periods already received', () => {
      const store = setup();
      selectedPdl.set(connected);
      consommationsValue.set({
        items: [consommation({ id: 'x', annee: 2024, mois: 5 })],
      });

      const rows = store.consommationRows();
      expect(rows).toHaveLength(36);
      expect(rows[0].id).toBe('x');
      expect(rows.filter((row) => row.data.entity === null)).toHaveLength(35);
    });

    it('should interleave simulated and real periods in one descending order', () => {
      const store = setup();
      selectedPdl.set(connected);
      consommationsValue.set({
        items: [
          consommation({ id: 'avril', annee: 2024, mois: 4 }),
          consommation({ id: 'mai', annee: 2024, mois: 5 }),
        ],
      });

      expect(
        store
          .consommationRows()
          .slice(0, 4)
          .map((row) => row.id),
      ).toEqual(['mai', 'avril', 'en-attente-2024-3', 'en-attente-2024-2']);
    });

    it('should keep a real period older than the window without extending it', () => {
      const store = setup();
      selectedPdl.set(connected);
      consommationsValue.set({
        items: [consommation({ id: 'vieux', annee: 2019, mois: 7 })],
      });

      const rows = store.consommationRows();
      expect(rows).toHaveLength(37);
      expect(rows.at(-1)!.id).toBe('vieux');
    });

    it('should tag the simulated rows as awaiting the connected distributor', () => {
      const store = setup();
      hasPermissions.mockReturnValue(true);
      selectedPdl.set({ unit: 'kwh', distributeur: DISTRIBUTOR.GRDF });
      consommationsValue.set({
        items: [consommation({ id: 'x', annee: 2024, mois: 5 })],
      });

      const attente = store.consommationRows()[1].data;
      expect(attente.entity).toBeNull();
      expect(attente.source.label).toBe('En attente GRDF');
      expect(attente.actions.map((action) => action.label)).toEqual([
        'Saisir une valeur manuelle',
      ]);
    });

    it('should keep the annual data independent from the simulated monthly periods', () => {
      const store = setup();
      selectedPdl.set(connected);
      consommationsValue.set({
        items: [consommation({ id: 'x', annee: 2024, mois: 5, consommation: 1234 })],
      });

      expect(store.consommationRows().length).toBeGreaterThan(1);
      expect(store.annualConsommations()).toEqual([]);
    });
  });

  describe('livraisonRows', () => {
    it('should return an empty array when there are no items', () => {
      const store = setup();
      expect(store.livraisonRows()).toEqual([]);
    });

    it('should sort by delivery date descending', () => {
      const store = setup();
      livraisonsValue.set({
        items: [
          livraison({ id: 'old', dateLivraison: new Date(2023, 0, 1) }),
          livraison({ id: 'new', dateLivraison: new Date(2023, 11, 31) }),
          livraison({ id: 'mid', dateLivraison: new Date(2023, 5, 15) }),
        ],
      });

      expect(store.livraisonRows().map((row) => row.id)).toEqual(['new', 'mid', 'old']);
    });
  });

  describe('annualLivraisons', () => {
    it('should return an empty list while the resource has not resolved', () => {
      const store = setup();
      expect(store.annualLivraisons()).toEqual([]);
    });

    it('should return an empty list when the API returns no year', () => {
      const store = setup();
      annualLivraisonsValue.set({ items: [] });

      expect(store.annualLivraisons()).toEqual([]);
    });

    it('should expose the API items untouched, without sorting or filling gaps', () => {
      const store = setup();
      const items = [annualLivraison({ annee: 2023 }), annualLivraison({ annee: 2019 })];
      annualLivraisonsValue.set({ items });

      expect(store.annualLivraisons()).toBe(items);
      expect(store.annualLivraisons().map((item) => item.annee)).toEqual([2023, 2019]);
    });

    it('should ignore the monthly resource, which no longer feeds the annual view', () => {
      const store = setup();
      livraisonsValue.set({
        items: [livraison({ dateLivraison: new Date(2023, 0, 1), quantiteLivree: 10 })],
      });

      expect(store.annualLivraisons()).toEqual([]);
    });
  });

  describe('annualConsommations', () => {
    it('should return an empty list while the resource has not resolved', () => {
      const store = setup();
      expect(store.annualConsommations()).toEqual([]);
    });

    it('should return an empty list when the API returns no year', () => {
      const store = setup();
      annualConsommationsValue.set({ items: [] });

      expect(store.annualConsommations()).toEqual([]);
    });

    it('should expose the API items untouched, without sorting or filling gaps', () => {
      const store = setup();
      const items = [
        annualConsommation({ annee: 2023 }),
        annualConsommation({ annee: 2019 }),
      ];
      annualConsommationsValue.set({ items });

      expect(store.annualConsommations()).toBe(items);
      expect(store.annualConsommations().map((item) => item.annee)).toEqual([2023, 2019]);
    });
  });

  describe('annual chart view model', () => {
    it('should expose the y-axis label from the PDL unit', () => {
      const store = setup();
      selectedPdl.set({ unit: 'kwh' });
      expect(store.comparaisonYAxisLabel()).toBe('Consommation en kWh');
    });

    it('should map the annual items to combo-chart bars sorted ascending', () => {
      const store = setup();
      annualConsommationsValue.set({
        items: [
          annualConsommation({ annee: 2023, quantite: 1200 }),
          annualConsommation({ annee: 2021, quantite: 900 }),
          annualConsommation({ annee: 2022, quantite: 1000 }),
        ],
      });

      expect(store.annualChartData().map((bar) => bar.category)).toEqual([
        '2021',
        '2022',
        '2023',
      ]);
      expect(store.annualChartData().find((bar) => bar.category === '2023')).toEqual({
        category: '2023',
        barSerie: 1200,
        lineSerie: 0,
        barItemColor: 'other-blossom',
      });
    });

    it('should plot only the years returned by the API', () => {
      const store = setup();
      annualConsommationsValue.set({
        items: [annualConsommation({ annee: 2023, quantite: 1200 })],
      });

      expect(store.annualChartData().map((bar) => bar.category)).toEqual(['2023']);
    });

    it('should flag the years holding missing data', () => {
      const store = setup();
      annualConsommationsValue.set({
        items: [
          annualConsommation({
            annee: 2021,
            statut: CONSOMMATION_ANNUAL_STATUS.MISSING_DATA,
          }),
          annualConsommation({ annee: 2023 }),
          annualConsommation({
            annee: 2024,
            statut: CONSOMMATION_ANNUAL_STATUS.CURRENT_YEAR,
          }),
        ],
      });

      expect(store.annualChartCategoryAlerts()).toEqual(['2021']);
      expect(store.annualChartCategoryConflicts()).toEqual([]);
    });

    it('should flag the years holding a conflict', () => {
      const store = setup();
      annualConsommationsValue.set({
        items: [
          annualConsommation({
            annee: 2023,
            statut: CONSOMMATION_ANNUAL_STATUS.CONFLICT,
            moisEnConflit: [6],
          }),
        ],
      });

      expect(store.annualChartCategoryConflicts()).toEqual(['2023']);
      expect(store.annualChartCategoryAlerts()).toEqual([]);
    });

    it('should leave the empty-year badges to the livraison mode', () => {
      const store = setup();
      annualConsommationsValue.set({ items: [annualConsommation({ annee: 2023 })] });

      expect(store.annualChartCategoryEmpties()).toEqual([]);
    });

    it('should map livraison annuelles to bars and empty-year badges', () => {
      const store = setup();
      isLivraisonHistory.set(true);
      selectedPdl.set({ unit: 'litre' });
      annualLivraisonsValue.set({
        items: [
          annualLivraison({
            annee: 2022,
            quantite: 0,
            nombreLivraisons: 0,
            statut: LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON,
          }),
          annualLivraison({ annee: 2023, quantite: 12 }),
        ],
      });

      expect(store.annualChartData().find((bar) => bar.category === '2023')).toEqual({
        category: '2023',
        barSerie: 12,
        lineSerie: 0,
        barItemColor: 'other-blossom',
      });
      expect(store.annualChartCategoryEmpties()).toEqual(['2022']);
      expect(store.annualChartCategoryAlerts()).toEqual([]);
      expect(store.annualChartCategoryConflicts()).toEqual([]);
    });

    it('should plot only the years sent by the API, without padding down to 2021', () => {
      const store = setup();
      isLivraisonHistory.set(true);
      selectedPdl.set({ unit: 'litre' });
      annualLivraisonsValue.set({
        items: [annualLivraison({ annee: 2023, quantite: 12 })],
      });

      expect(store.annualChartData().map((bar) => bar.category)).toEqual(['2023']);
      expect(store.annualChartCategoryEmpties()).toEqual([]);
    });

    it('should plot the current year when the API marks it annee_en_cours', () => {
      const store = setup();
      isLivraisonHistory.set(true);
      selectedPdl.set({ unit: 'litre' });
      annualLivraisonsValue.set({
        items: [
          annualLivraison({
            annee: 2024,
            quantite: 12,
            statut: LIVRAISON_ANNUAL_STATUS.CURRENT_YEAR,
          }),
        ],
      });

      expect(store.annualChartData().find((bar) => bar.category === '2024')).toEqual({
        category: '2024',
        barSerie: 12,
        lineSerie: 0,
        barItemColor: 'other-khaki',
      });
      expect(store.annualChartCategoryEmpties()).not.toContain('2024');
    });
  });

  describe('comparaison mensuelle view model', () => {
    it('should expose the monthly title from the energy label', () => {
      const store = setup();
      selectedPdl.set({ unit: 'kwh', typeEnergie: 'electricite' });
      typeEnergieEntities.set([{ code: 'electricite', label: 'Électricité' }]);

      expect(store.comparaisonMensuelleTitle()).toBe(
        "Comparaison de la consommation mensuelle d'électricité par année",
      );
    });

    it('should build monthly series and default visible years', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-08-15'));

      const store = setup();
      consommationsValue.set({
        items: [consommation({ annee: 2025, mois: 8, consommation: 4256 })],
      });

      expect(store.comparaisonMensuelleCategories()).toHaveLength(12);
      expect(store.defaultVisibleComparaisonYears()).toEqual([2024, 2025, 2026]);
      expect(store.visibleYears()).toEqual([2024, 2025, 2026]);
      expect(
        store.comparaisonMensuelleSeries().find((entry) => entry.year === 2025)
          ?.values[7],
      ).toBe(4256);

      vi.useRealTimers();
    });

    it('should toggle a year off and back on', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-08-15'));
      const store = setup();

      store.toggleYear(2024);
      expect(store.visibleYears()).toEqual([2025, 2026]);
      expect(store.isYearVisible(2024)).toBe(false);

      store.toggleYear(2024);
      expect(store.visibleYears()).toEqual([2024, 2025, 2026]);

      vi.useRealTimers();
    });

    it('should keep at least one visible year', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-08-15'));
      const store = setup();

      store.toggleYear(2024);
      store.toggleYear(2025);
      store.toggleYear(2026);

      expect(store.visibleYears()).toEqual([2026]);

      vi.useRealTimers();
    });

    it('should restore the default visible years', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-08-15'));
      const store = setup();

      store.toggleYear(2024);
      store.resetYears();

      expect(store.visibleYears()).toEqual([2024, 2025, 2026]);

      vi.useRealTimers();
    });
  });

  describe('livraison monthly comparison', () => {
    it('should default to the current year and N-1', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-08-15'));

      const store = setup();
      isLivraisonHistory.set(true);

      expect(store.defaultVisibleComparaisonYears()).toEqual([2025, 2026]);
      expect(store.visibleYears()).toEqual([2025, 2026]);
      expect(store.canResetYears()).toBe(false);
      expect(store.comparaisonMensuelleYAxisLabel()).toBe('Quantités livrées en ');

      vi.useRealTimers();
    });

    it('should aggregate livraisons by month and expose grouped bar series', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-08-15'));

      const store = setup();
      isLivraisonHistory.set(true);
      selectedPdl.set({ unit: 'litre', typeEnergie: 'fioul' });
      typeEnergieEntities.set([{ code: 'fioul', label: 'Fioul' }]);
      livraisonsValue.set({
        items: [
          livraison({
            id: 'l-feb-26',
            dateLivraison: new Date(2026, 1, 10),
            quantiteLivree: 2400,
          }),
          livraison({
            id: 'l-feb-25',
            dateLivraison: new Date(2025, 1, 12),
            quantiteLivree: 2800,
          }),
        ],
      });

      expect(store.comparaisonMensuelleTitle()).toBe(
        'Comparaison des quantités livrées de fioul par mois (en L)',
      );
      expect(store.comparaisonMensuelleYAxisLabel()).toBe('Quantités livrées en L');
      expect(
        store.comparaisonMensuelleSeries().find((entry) => entry.year === 2026)
          ?.values[1],
      ).toBe(2400);
      expect(store.comparaisonMensuelleGroupedBarSeries().map((bar) => bar.name)).toEqual(
        ['2025', '2026'],
      );

      vi.useRealTimers();
    });

    it('should allow deselecting every year and block a fourth year', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-08-15'));
      const store = setup();
      isLivraisonHistory.set(true);

      store.toggleYear(2024);
      expect(store.visibleYears()).toEqual([2024, 2025, 2026]);
      expect(store.canResetYears()).toBe(true);
      expect(store.isYearToggleBlocked(2023)).toBe(true);

      store.toggleYear(2023);
      expect(store.visibleYears()).toEqual([2024, 2025, 2026]);

      store.toggleYear(2024);
      store.toggleYear(2025);
      store.toggleYear(2026);
      expect(store.visibleYears()).toEqual([]);
      expect(store.hasVisibleComparaisonYears()).toBe(false);

      store.resetYears();
      expect(store.visibleYears()).toEqual([2025, 2026]);
      expect(store.canResetYears()).toBe(false);

      vi.useRealTimers();
    });
  });

  describe('aggregated view signals', () => {
    it('should count consommation rows when not in livraison mode', () => {
      const store = setup();
      isLivraisonHistory.set(false);
      consommationsValue.set({
        items: [consommation(), consommation({ id: 'c2', mois: 2 })],
      });

      expect(store.resultCount()).toBe(2);
    });

    it('should count livraison rows when in livraison mode', () => {
      const store = setup();
      isLivraisonHistory.set(true);
      livraisonsValue.set({ items: [livraison()] });

      expect(store.resultCount()).toBe(1);
    });

    it('should reflect the consommation loading state when not in livraison mode', () => {
      const store = setup();
      isLivraisonHistory.set(false);
      consommationsIsLoading.set(true);

      expect(store.isLoading()).toBe(true);
    });

    it('should reflect the livraison loading state when in livraison mode', () => {
      const store = setup();
      isLivraisonHistory.set(true);
      livraisonsIsLoading.set(true);

      expect(store.isLoading()).toBe(true);
    });

    it('should expose the matching empty message and card title per mode', () => {
      const store = setup();

      isLivraisonHistory.set(false);
      expect(store.emptyMessage()).toBe('Aucun historique de consommation');
      expect(store.cardTitle()).toBe('Historique des consommations');

      isLivraisonHistory.set(true);
      expect(store.emptyMessage()).toBe('Aucun historique de livraison');
      expect(store.cardTitle()).toBe('Historique des livraisons');
    });

    it('should flag an empty history only when loading is finished and no rows exist', () => {
      const store = setup();
      isLivraisonHistory.set(false);
      consommationsValue.set({ items: [] });
      consommationsIsLoading.set(false);

      expect(store.hasEmptyHistory()).toBe(true);

      consommationsIsLoading.set(true);
      expect(store.hasEmptyHistory()).toBe(false);

      consommationsIsLoading.set(false);
      consommationsValue.set({ items: [consommation()] });
      expect(store.hasEmptyHistory()).toBe(false);
    });

    it('should flag an empty annual history independently from the monthly list', () => {
      const store = setup();
      consommationsValue.set({ items: [consommation()] });
      annualConsommationsValue.set({ items: [] });
      annualConsommationsIsLoading.set(false);

      expect(store.hasNoAnnualConsommations()).toBe(true);

      annualConsommationsIsLoading.set(true);
      expect(store.hasNoAnnualConsommations()).toBe(false);

      annualConsommationsIsLoading.set(false);
      annualConsommationsValue.set({ items: [annualConsommation()] });
      expect(store.hasNoAnnualConsommations()).toBe(false);
    });
  });

  describe('delivered energy chart unit', () => {
    it('should keep litres by default and convert the bars when switching to kWh', () => {
      const store = setup();
      isLivraisonHistory.set(true);
      selectedPdl.set({
        id: 'pdl-fioul',
        unit: 'litre',
        typeEnergie: 'fioul_domestique',
      });
      typeEnergieEntities.set([{ code: 'fioul_domestique', label: 'Fioul domestique' }]);
      conversionFactor.set(() => 9.97);
      annualLivraisonsValue.set({
        items: [annualLivraison({ annee: 2023, quantite: 1500 })],
      });

      expect(store.canSwitchChartUnit()).toBe(true);
      expect(store.comparaisonTitle()).toBe(
        'Évolution des quantités de fioul domestique livrées par an en',
      );
      expect(store.comparaisonYAxisLabel()).toBe('Volumes livrés en Litres');
      expect(store.annualChartData()[0].barSerie).toBe(1500);
      expect(store.equivalenceTooltip()).toBe(
        '1 L de fioul = 9,97 kWh (coefficient de l’arrêté tertiaire).',
      );

      const nativeTooltip = store.formatAnnualChartTooltip([
        { seriesIndex: 0, name: '2023', value: 1500 },
      ]);
      expect(nativeTooltip).toContain('L (');
      expect(nativeTooltip).toContain('kWh)');

      store.setChartUnit('kwh');

      expect(store.chartSeriesUnit()).toBe('kWh');
      expect(store.comparaisonYAxisLabel()).toBe('Volumes livrés en kWh');
      expect(store.annualChartData()[0].barSerie).toBeCloseTo(1500 * 9.97);

      const kwhTooltip = store.formatAnnualChartTooltip([
        { seriesIndex: 0, name: '2023', value: 1500 * 9.97 },
      ]);
      expect(kwhTooltip).toContain('kWh (');
      expect(kwhTooltip).toContain('L)');
    });

    it('should hide the switch and the coefficient when the livraison is already in kWh', () => {
      const store = setup();
      isLivraisonHistory.set(true);
      selectedPdl.set({ id: 'pdl-kwh', unit: 'kwh', typeEnergie: 'fioul_domestique' });

      expect(store.canSwitchChartUnit()).toBe(false);
      expect(store.equivalenceTooltip()).toBeNull();
      expect(store.comparaisonTitle()).toBe(
        'Évolution des quantités livrées par an en kWh',
      );
    });

    it('should keep kWh disabled when the referential has no factor', () => {
      const store = setup();
      isLivraisonHistory.set(true);
      selectedPdl.set({
        id: 'pdl-gnl',
        unit: 'm3',
        typeEnergie: 'gaz_naturel_liquefie',
      });
      conversionFactor.set(() => null);

      expect(store.canSwitchChartUnit()).toBe(true);
      expect(store.conversionCoefficient()).toBeNull();
      expect(store.equivalenceTooltip()).toBeNull();
      store.setChartUnit('kwh');
      expect(store.chartUnit()).toBe('native');
    });

    it('should return to the entered unit when the selected PDL changes', () => {
      const store = setup();
      isLivraisonHistory.set(true);
      selectedPdl.set({
        id: 'pdl-fioul',
        unit: 'litre',
        typeEnergie: 'fioul_domestique',
      });
      conversionFactor.set(() => 9.97);
      store.setChartUnit('kwh');

      selectedPdl.set({
        id: 'pdl-other',
        unit: 'kg',
        typeEnergie: 'propane',
      });

      expect(store.chartUnit()).toBe('native');
    });
  });

  describe('network final energy', () => {
    it('should keep gas in kWh PCS and offer kWh PCI with both values in the tooltip', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-08-15'));
      const store = setup();
      selectedPdl.set({ id: 'pdl-gaz', unit: 'kwh', typeEnergie: 'gaz_naturel' });
      typeEnergieEntities.set([{ code: 'gaz_naturel', label: 'Gaz naturel' }]);
      conversionFactor.set(() => 0.9);
      consommationsValue.set({
        items: [
          consommation({
            annee: 2026,
            mois: 3,
            consommation: 8800,
            facteurKwh: 0.9,
            quantiteKwh: 7920,
          }),
        ],
      });
      annualConsommationsValue.set({
        items: [annualConsommation({ annee: 2026, quantite: 8800, quantiteKwh: 7920 })],
      });

      expect(store.canSwitchChartUnit()).toBe(true);
      expect(store.comparaisonMensuelleTitle()).toBe(
        'Comparaison de la consommation mensuelle de gaz en',
      );
      expect(store.chartSeriesUnit()).toBe('kWh PCS');
      expect(store.comparaisonMensuelleYAxisLabel()).toBe('Consommation en kWh PCS');
      expect(store.annualChartData()[0].barSerie).toBe(8800);
      expect(store.equivalenceTooltip()).toContain('1 kWh PCS = 0,9 kWh PCI.');
      expect(store.consommationRows()[0].data.values[0].unit).toBe('kWh PCS');
      expect(store.consommationRows()[0].data.energieFinale).toBeCloseTo(7920);

      const pcsTooltip = store.formatComparaisonMensuelleTooltip([
        { axisValue: 'mars', seriesName: '2026', value: 8800 },
      ]);
      expect(pcsTooltip).toContain('kWh PCS (');
      expect(pcsTooltip).toContain('kWh PCI)');

      store.setChartUnit('kwh');

      expect(store.chartSeriesUnit()).toBe('kWh PCI');
      expect(store.annualChartData()[0].barSerie).toBeCloseTo(7920);
      expect(
        store.comparaisonMensuelleChartSeries().find((series) => series.name === '2026')
          ?.values[2],
      ).toBeCloseTo(7920);
      const pciTooltip = store.formatComparaisonMensuelleTooltip([
        { axisValue: 'mars', seriesName: '2026', value: 7920 },
      ]);
      expect(pciTooltip).toContain('kWh PCI (');
      expect(pciTooltip).toContain('kWh PCS)');

      vi.useRealTimers();
    });

    it('should announce the first row factor different from 1, not the referential', () => {
      const store = setup();
      selectedPdl.set({ id: 'pdl-gaz', unit: 'kwh', typeEnergie: 'gaz_naturel' });
      conversionFactor.set(() => 0.5);
      consommationsValue.set({
        items: [
          consommation({ facteurKwh: 1 }),
          consommation({ facteurKwh: 0.9 }),
          consommation({ facteurKwh: 0.77 }),
        ],
      });

      const tooltip = store.equivalenceTooltip();
      expect(tooltip).toContain('1 kWh PCS = 0,9 kWh PCI.');
      expect(tooltip).not.toContain('0,5');
      expect(tooltip).not.toContain('0,77');
    });

    it('should not plot the raw annual quantity when final energy is absent', () => {
      const store = setup();
      selectedPdl.set({ id: 'pdl-rcu', unit: 'kwh', typeEnergie: 'rcu' });
      annualConsommationsValue.set({
        items: [annualConsommation({ annee: 2024, quantite: 1000, quantiteKwh: null })],
      });

      expect(store.annualChartData()[0].barSerie).toBe(0);
    });

    it('should hide the gas coefficient when every row is already final energy', () => {
      const store = setup();
      selectedPdl.set({ id: 'pdl-gaz', unit: 'kwh', typeEnergie: 'gaz_naturel' });
      conversionFactor.set(() => 0.9);
      consommationsValue.set({
        items: [consommation({ consommation: 100, facteurKwh: 1, quantiteKwh: 100 })],
      });

      expect(store.canSwitchChartUnit()).toBe(true);
      expect(store.equivalenceTooltip()).toBeNull();
      expect(store.consommationRows()[0].data.energieFinale).toBe(100);
    });

    it('should show heat network history and chart in final energy without a switch', () => {
      const store = setup();
      selectedPdl.set({ id: 'pdl-rcu', unit: 'kwh', typeEnergie: 'rcu' });
      conversionFactor.set(() => 0.77);
      consommationsValue.set({
        items: [
          consommation({
            annee: 2024,
            mois: 1,
            consommation: 1000,
            facteurKwh: 0.77,
            quantiteKwh: 770,
          }),
        ],
      });
      annualConsommationsValue.set({
        items: [annualConsommation({ annee: 2024, quantite: 1000, quantiteKwh: 770 })],
      });

      expect(store.canSwitchChartUnit()).toBe(false);
      expect(store.comparaisonTitle()).toBe(
        'Comparaison de la consommation annuelle (en kWh)',
      );
      expect(store.annualChartData()[0].barSerie).toBeCloseTo(770);
      expect(store.equivalenceTooltip()).toContain('réseau de chaleur');
      expect(store.consommationRows()[0].data.values[0].value).toBeCloseTo(770);
      expect(store.consommationRows()[0].data.energieFinale).toBeNull();
    });

    it('should convert a cold network chart without a unit switch', () => {
      const store = setup();
      selectedPdl.set({ id: 'pdl-rfu', unit: 'kwh', typeEnergie: 'rfu' });
      conversionFactor.set(() => 0.5);
      consommationsValue.set({
        items: [consommation({ annee: 2024, mois: 1, facteurKwh: 0.25 })],
      });
      annualConsommationsValue.set({
        items: [annualConsommation({ annee: 2024, quantite: 400, quantiteKwh: 100 })],
      });

      expect(store.canSwitchChartUnit()).toBe(false);
      expect(store.annualChartData()[0].barSerie).toBe(100);
      expect(store.equivalenceTooltip()).toContain(
        '1 kWh de réseau de froid = 0,25 kWh.',
      );
    });

    it('should leave electricity unchanged', () => {
      const store = setup();
      selectedPdl.set({ id: 'pdl-elec', unit: 'kwh', typeEnergie: 'electricite' });
      typeEnergieEntities.set([{ code: 'electricite', label: 'Électricité' }]);
      conversionFactor.set(() => 1);
      consommationsValue.set({
        items: [consommation({ consommation: 100, facteurKwh: 0.9, quantiteKwh: 90 })],
      });
      annualConsommationsValue.set({
        items: [annualConsommation({ quantite: 100, quantiteKwh: 90 })],
      });

      expect(store.canSwitchChartUnit()).toBe(false);
      expect(store.equivalenceTooltip()).toBeNull();
      expect(store.annualChartData()[0].barSerie).toBe(100);
      expect(store.consommationRows()[0].data.values[0].value).toBe(100);
      expect(store.consommationRows()[0].data.values[0].unit).toBe('kWh');
      expect(store.comparaisonTitle()).toBe(
        "Comparaison de la consommation annuelle d'électricité (en kWh)",
      );
    });
  });

  describe('connectedDistributor', () => {
    it('should expose no distributor when the PDL is not connected, even if communicant', () => {
      const store = setup();
      selectedPdl.set({ unit: 'kwh', estCommunicant: true, distributeur: null });

      expect(store.connectedDistributor()).toBeNull();
      expect(store.isConnectedDistributor()).toBe(false);
      expect(store.connectedDistributorLabel()).toBe('');
    });

    it('should expose the distributor connected to the selected PDL', () => {
      const store = setup();
      selectedPdl.set({
        unit: 'kwh',
        estCommunicant: false,
        distributeur: DISTRIBUTOR.GRDF,
      });

      expect(store.connectedDistributor()).toBe(DISTRIBUTOR.GRDF);
      expect(store.isConnectedDistributor()).toBe(true);
      expect(store.connectedDistributorLabel()).toBe('GRDF');
    });
  });
});
