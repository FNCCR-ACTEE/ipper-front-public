import { CONSOMMATION_ANNUAL_STATUS } from '@domains/consommations-pdl/consommations-pdl-types';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { MANDATE_TYPE, PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { ComparaisonMensuelleSeries } from '@features/consommation-pdl/model/consommation-pdl.types';
import {
  buildConsommationSiteTabs,
  buildSiteChartTitlePrefix,
  buildSiteMonthlySeries,
  formatWaterAnnualChartTooltip,
  resolveSiteChartEmptyState,
  SITE_CHART_EMPTY_STATE,
  resolveSiteEnergyChart,
  scaleSiteMonthlySeries,
  hasPartialSiteAllocation,
  siteAffectationRate,
  isSitePdlExcludedFromKwh,
  siteKwhExclusionMessage,
  siteQuantityFactor,
  sumMonthlySeries,
  sumProratedConsommationAnnual,
  sumProratedWaterAnnual,
  toWaterAnnualChartCategoryEmpties,
  toWaterAnnualChartData,
} from './consommation-site.utils';

const typeEnergies: TypeEnergie[] = [
  {
    id: 'electricite',
    category: 'electricite',
    canBeCommunicating: true,
    withPdlNumberVerification: true,
    code: 'electricite',
    label: 'Électricité',
    typeReseau: 'Réseau de distribution',
    iconName: 'electricty',
    units: [{ value: 'kwh', label: 'kWh' }],
    defaultUnit: 'kwh',
  },
  {
    id: 'bois_buches',
    category: 'bois',
    canBeCommunicating: false,
    withPdlNumberVerification: false,
    code: 'bois_buches',
    label: 'Bois - Bûches',
    typeReseau: 'Hors-réseau',
    iconName: 'wood-logs',
    units: [
      { value: 'stere', label: 'Stères' },
      { value: 'kg', label: 'kg' },
    ],
    defaultUnit: 'stere',
  },
  {
    id: 'fioul_domestique',
    category: 'fioul_charbon',
    canBeCommunicating: false,
    withPdlNumberVerification: false,
    code: 'fioul_domestique',
    label: 'Fioul domestique',
    typeReseau: 'Hors-réseau',
    iconName: 'fuel-generic',
    units: [{ value: 'L', label: 'L' }],
    defaultUnit: 'L',
  },
  {
    id: 'eau',
    category: 'eau',
    canBeCommunicating: false,
    withPdlNumberVerification: false,
    code: 'eau',
    label: 'Eau',
    typeReseau: 'Eau',
    iconName: 'water',
    units: [{ value: 'm3', label: 'm³' }],
    defaultUnit: 'm3',
  },
];

function mockPdl(
  overrides: Partial<PointDeLivraison> &
    Pick<PointDeLivraison, 'id' | 'typeEnergie' | 'unit'>,
): PointDeLivraison {
  return {
    opId: 'op-1',
    customIdentifier: null,
    lastDataUpdate: null,
    position: null,
    description: '',
    estCommunicant: false,
    distributeur: null,
    mandatStatus: MANDATE_TYPE.NOT_APPLICABLE,
    typeRattachement: 'sites_batiments',
    armoire: null,
    contrat: {
      identifiant: null,
      fournisseur: null,
      dateDebut: null,
      dateFin: null,
      puissanceSouscrite: null,
      optionTarifaire: null,
      tarif: null,
      prestataireReseau: null,
      sousStationAssociee: null,
      consommationAnnuelleReference: null,
      profilConsommation: null,
    },
    distribution: {
      items: [{ siteId: 'site-1', siteName: 'Site', percentage: 100, batiments: [] }],
    },
    pdlIdentifier: overrides.id,
    marqueModele: null,
    dateMiseEnService: null,
    volumeDeStockage: null,
    ...overrides,
  };
}

describe('consommation site tabs', () => {
  it('groups delivery points by energy without the unit', () => {
    const tabs = buildConsommationSiteTabs(
      [
        mockPdl({ id: 'e-2', typeEnergie: 'electricite', unit: 'kwh' }),
        mockPdl({ id: 'bois-kg', typeEnergie: 'bois_buches', unit: 'kg' }),
        mockPdl({ id: 'e-1', typeEnergie: 'electricite', unit: 'kwh' }),
        mockPdl({ id: 'bois-st', typeEnergie: 'bois_buches', unit: 'stere' }),
        mockPdl({ id: 'fioul', typeEnergie: 'fioul_domestique', unit: 'L' }),
        mockPdl({ id: 'fioul-kwh', typeEnergie: 'fioul_domestique', unit: 'kwh' }),
      ],
      typeEnergies,
    );

    expect(tabs.map((tab) => tab.label)).toEqual([
      'Électricité',
      'Fioul domestique',
      'Bois - Bûches',
    ]);
    expect(tabs[0].pdls.map((pdl) => pdl.id)).toEqual(['e-1', 'e-2']);
    expect(tabs[1].pdls.map((pdl) => pdl.id)).toEqual(['fioul', 'fioul-kwh']);
    expect(tabs[2].isLivraison).toBe(true);
    expect(tabs[0].isLivraison).toBe(false);
  });

  it('puts the water meters last, as a non-delivery tab', () => {
    const tabs = buildConsommationSiteTabs(
      [
        mockPdl({ id: 'eau-1', typeEnergie: 'eau', unit: 'm3' }),
        mockPdl({ id: 'e-1', typeEnergie: 'electricite', unit: 'kwh' }),
        mockPdl({ id: 'charbon', typeEnergie: 'charbon', unit: 'kg' }),
      ],
      typeEnergies,
    );

    const waterTab = tabs.at(-1);
    expect(waterTab?.label).toBe('Eau');
    expect(waterTab?.isWater).toBe(true);
    expect(waterTab?.isLivraison).toBe(false);
    expect(tabs[0].isWater).toBe(false);
  });

  it('builds the chart title without the unit', () => {
    expect(buildSiteChartTitlePrefix('Fioul domestique', false)).toBe(
      'Consommation annuelle de fioul domestique en',
    );
    expect(buildSiteChartTitlePrefix('Électricité', true)).toBe(
      "Consommation mensuelle d'électricité en",
    );
  });
});

describe('resolveSiteEnergyChart', () => {
  it('switches fioul between litres and kWh', () => {
    const chart = resolveSiteEnergyChart({
      typeEnergie: 'fioul_domestique',
      energyLabel: 'Fioul domestique',
      isLivraison: true,
      units: ['L'],
      selected: 'native',
      coefficient: 9.97,
      nativeUnitLabel: 'L',
    });

    expect(chart.showSwitch).toBe(true);
    expect(chart.kind).toBe('native');
    expect(chart.unitLabel).toBe('L');
    expect(chart.canSelectKwh).toBe(true);
    expect(chart.tooltip).toContain('1 L de fioul = 9,97 kWh');
    expect(chart.options.map((option) => option.label)).toEqual(['L', 'kWh']);

    const kwh = resolveSiteEnergyChart({
      typeEnergie: 'fioul_domestique',
      energyLabel: 'Fioul domestique',
      isLivraison: true,
      units: ['L'],
      selected: 'kwh',
      coefficient: 9.97,
      nativeUnitLabel: 'L',
    });
    expect(kwh.kind).toBe('converted');
    expect(kwh.unitLabel).toBe('kWh');
  });

  it('forces kWh without a switch when the same energy uses several units', () => {
    const chart = resolveSiteEnergyChart({
      typeEnergie: 'fioul_domestique',
      energyLabel: 'Fioul domestique',
      isLivraison: true,
      units: ['L', 'kwh'],
      selected: 'native',
      coefficient: undefined,
      nativeUnitLabel: '',
    });

    expect(chart.kind).toBe('forced-kwh');
    expect(chart.showSwitch).toBe(false);
    expect(chart.canSelectKwh).toBe(false);
    expect(chart.tooltip).toBeNull();
    expect(chart.unitLabel).toBe('kWh');
  });

  it('labels a mixed gas tab in kWh PCI', () => {
    const chart = resolveSiteEnergyChart({
      typeEnergie: 'gaz_naturel',
      energyLabel: 'Gaz naturel',
      isLivraison: false,
      units: ['kwh', 'm3'],
      selected: 'native',
      coefficient: 0.9,
      nativeUnitLabel: '',
    });

    expect(chart.kind).toBe('forced-kwh');
    expect(chart.showSwitch).toBe(false);
    expect(chart.unitLabel).toBe('kWh PCI');
  });

  it('does not offer a kWh switch for water', () => {
    const chart = resolveSiteEnergyChart({
      typeEnergie: 'eau',
      energyLabel: 'Eau',
      isLivraison: false,
      units: ['m3'],
      selected: 'native',
      coefficient: null,
      nativeUnitLabel: 'm³',
    });

    expect(chart.showSwitch).toBe(false);
    expect(chart.options).toEqual([]);
    expect(chart.unitLabel).toBe('m³');
    expect(chart.tooltip).toBeNull();
  });

  it('switches gaz between kWh PCS and kWh PCI', () => {
    const chart = resolveSiteEnergyChart({
      typeEnergie: 'gaz_naturel',
      energyLabel: 'Gaz naturel',
      isLivraison: false,
      units: ['kwh'],
      selected: 'native',
      coefficient: 0.9,
      nativeUnitLabel: 'kWh',
    });

    expect(chart.unitLabel).toBe('kWh PCS');
    expect(chart.options.map((option) => option.label)).toEqual(['kWh PCS', 'kWh PCI']);
    expect(chart.tooltip).toContain('1 kWh PCS = 0,9 kWh PCI.');

    const pci = resolveSiteEnergyChart({
      typeEnergie: 'gaz_naturel',
      energyLabel: 'Gaz naturel',
      isLivraison: false,
      units: ['kwh'],
      selected: 'kwh',
      coefficient: 0.9,
      nativeUnitLabel: 'kWh',
    });
    expect(pci.kind).toBe('converted');
    expect(pci.unitLabel).toBe('kWh PCI');
  });

  it('hides the switch and the coefficient for electricity', () => {
    const chart = resolveSiteEnergyChart({
      typeEnergie: 'electricite',
      energyLabel: 'Électricité',
      isLivraison: false,
      units: ['kwh'],
      selected: 'kwh',
      coefficient: 1,
      nativeUnitLabel: 'kWh',
    });

    expect(chart.showSwitch).toBe(false);
    expect(chart.tooltip).toBeNull();
    expect(chart.unitLabel).toBe('kWh');
  });

  it('disables kWh when the official coefficient is missing', () => {
    const chart = resolveSiteEnergyChart({
      typeEnergie: 'gaz_naturel_liquefie',
      energyLabel: 'GNL',
      isLivraison: true,
      units: ['m3'],
      selected: 'kwh',
      coefficient: null,
      nativeUnitLabel: 'm³',
    });

    expect(chart.kind).toBe('native');
    expect(chart.unitLabel).toBe('m³');
    expect(chart.canSelectKwh).toBe(false);
    expect(chart.options[1]).toEqual(
      expect.objectContaining({ disabled: true, disabledHint: 'conversion impossible' }),
    );
    expect(chart.tooltip).toBeNull();
  });

  it('keeps an info tooltip for a heat network already entered in kWh', () => {
    const chart = resolveSiteEnergyChart({
      typeEnergie: 'rcu',
      energyLabel: 'Réseau de chaleur',
      isLivraison: false,
      units: ['kwh'],
      selected: 'native',
      coefficient: 0.77,
      nativeUnitLabel: 'kWh',
    });

    expect(chart.showSwitch).toBe(false);
    expect(chart.canSelectKwh).toBe(false);
    expect(chart.tooltip).toContain('réseau de chaleur');
    expect(chart.unitLabel).toBe('kWh');
  });
});

describe('site quantity conversion', () => {
  it('converts each delivery point with its own coefficient', () => {
    expect(
      siteQuantityFactor({ typeEnergie: 'fioul_domestique', unit: 'L' }, 9.97, 'native'),
    ).toBe(1);
    expect(
      siteQuantityFactor(
        { typeEnergie: 'fioul_domestique', unit: 'L' },
        9.97,
        'forced-kwh',
      ),
    ).toBe(9.97);
    expect(
      siteQuantityFactor(
        { typeEnergie: 'fioul_domestique', unit: 'kwh' },
        null,
        'forced-kwh',
      ),
    ).toBe(1);
    expect(
      siteQuantityFactor({ typeEnergie: 'gaz_naturel', unit: 'kwh' }, 0.9, 'converted'),
    ).toBe(0.9);
    expect(
      siteQuantityFactor(
        { typeEnergie: 'gaz_naturel_liquefie', unit: 'm3' },
        null,
        'forced-kwh',
      ),
    ).toBe(0);
  });

  it('names the delivery points left out of a forced kWh total', () => {
    const litres = { typeEnergie: 'fioul_domestique', unit: 'L' };
    const kwh = { typeEnergie: 'fioul_domestique', unit: 'kwh' };

    expect(isSitePdlExcludedFromKwh(litres, null, 'forced-kwh')).toBe(true);
    expect(isSitePdlExcludedFromKwh(kwh, null, 'forced-kwh')).toBe(false);
    expect(isSitePdlExcludedFromKwh(litres, undefined, 'forced-kwh')).toBe(true);
    expect(isSitePdlExcludedFromKwh(kwh, undefined, 'forced-kwh')).toBe(false);
    expect(isSitePdlExcludedFromKwh(litres, null, 'native')).toBe(false);
    expect(siteKwhExclusionMessage(0)).toBeNull();
    expect(siteKwhExclusionMessage(1)).toBe('1 PDL exclu faute de coefficient');
    expect(siteKwhExclusionMessage(2)).toBe('2 PDL exclus faute de coefficient');
  });

  it('scales monthly values and keeps missing months empty', () => {
    expect(
      scaleSiteMonthlySeries(
        [
          {
            year: 2025,
            values: [10, null, 2, null, null, null, null, null, null, null, null, null],
          },
        ],
        2,
      )[0].values.slice(0, 3),
    ).toEqual([20, null, 4]);
  });
});

describe('buildSiteMonthlySeries', () => {
  it('keeps the API quantity and leaves missing months empty', () => {
    const series = buildSiteMonthlySeries(
      [{ annee: 2025, mois: 2, quantite: 875 }],
      2025,
    );
    const year = series.find((entry) => entry.year === 2025);

    expect(year?.values[0]).toBeNull();
    expect(year?.values[1]).toBe(875);
  });
});

describe('site aggregation', () => {
  const month = (value: number | null): ComparaisonMensuelleSeries => ({
    year: 2026,
    values: [value, null, null, null, null, null, null, null, null, null, null, null],
  });

  it('uses the global site rate for a building-level distribution', () => {
    const pdl = mockPdl({
      id: 'pdl-1',
      typeEnergie: 'electricite',
      unit: 'kwh',
      distribution: {
        items: [
          {
            siteId: 'site-1',
            siteName: 'Site',
            percentage: null,
            batiments: [
              { batimentId: 'b1', batimentName: 'Mairie', percentage: 40 },
              { batimentId: 'b2', batimentName: 'École', percentage: 30 },
            ],
          },
        ],
      },
    });

    expect(siteAffectationRate(pdl, 'site-1')).toBe(70);
  });

  it('sums monthly quantities across delivery points', () => {
    expect(sumMonthlySeries([[month(700)], [month(300)]])[0].values[0]).toBe(1000);
  });

  it('sums annual quantities year by year', () => {
    expect(
      sumProratedConsommationAnnual([
        [
          {
            annee: 2025,
            quantite: 700,
            statut: CONSOMMATION_ANNUAL_STATUS.FILLED,
            moisManquants: [],
            moisEnConflit: [],
          },
        ],
        [
          {
            annee: 2025,
            quantite: 150,
            statut: CONSOMMATION_ANNUAL_STATUS.FILLED,
            moisManquants: [],
            moisEnConflit: [],
          },
        ],
      ]),
    ).toEqual([expect.objectContaining({ annee: 2025, quantite: 850 })]);
  });

  it('flags a partial site allocation when a delivery point is below 100%', () => {
    expect(hasPartialSiteAllocation([100, 100])).toBe(false);
    expect(hasPartialSiteAllocation([100, 30])).toBe(true);
    expect(hasPartialSiteAllocation([100])).toBe(false);
    expect(hasPartialSiteAllocation([40])).toBe(true);
  });
});

describe('site water consumption', () => {
  it('sums the prorated volumes per year and keeps a year without any volume empty', () => {
    expect(
      sumProratedWaterAnnual([
        [
          { annee: 2024, volume: 100 },
          { annee: 2025, volume: null },
        ],
        [
          { annee: 2023, volume: null },
          { annee: 2024, volume: 50.5 },
          { annee: 2025, volume: null },
        ],
      ]),
    ).toEqual([
      { annee: 2023, volume: null },
      { annee: 2024, volume: 150.5 },
      { annee: 2025, volume: null },
    ]);
  });

  it('does not plot an empty year and flags it as empty under the axis', () => {
    const volumes = [
      { annee: 2025, volume: null },
      { annee: 2024, volume: 1200 },
    ];

    expect(toWaterAnnualChartData(volumes)).toEqual([
      expect.objectContaining({ category: '2024', barSerie: 1200, lineSerie: 0 }),
      expect.objectContaining({ category: '2025', barSerie: 0, lineSerie: 0 }),
    ]);
    expect(toWaterAnnualChartCategoryEmpties(volumes)).toEqual(['2025']);
  });

  it('shows the volume of the hovered year in m³ and nothing on an empty year', () => {
    const volumes = [
      { annee: 2024, volume: 2580 },
      { annee: 2025, volume: null },
    ];

    expect(
      formatWaterAnnualChartTooltip([{ name: '2024', seriesIndex: 0 }], volumes, 'm³'),
    ).toContain('m³');
    expect(
      formatWaterAnnualChartTooltip([{ name: '2025', seriesIndex: 0 }], volumes, 'm³'),
    ).toBe('');
  });
});

describe('resolveSiteChartEmptyState', () => {
  const consumptionTab = { isWater: false, isLivraison: false };
  const deliveryTab = { isWater: false, isLivraison: true };
  const waterTab = { isWater: true, isLivraison: false };

  it('has no empty state without an active tab or once data was entered', () => {
    expect(resolveSiteChartEmptyState(null, false)).toBeNull();
    expect(resolveSiteChartEmptyState(consumptionTab, true)).toBeNull();
  });

  it('picks the empty state of the active tab', () => {
    expect(resolveSiteChartEmptyState(consumptionTab, false)).toBe(
      SITE_CHART_EMPTY_STATE.CONSOMMATION,
    );
    expect(resolveSiteChartEmptyState(deliveryTab, false)).toBe(
      SITE_CHART_EMPTY_STATE.LIVRAISON,
    );
    expect(resolveSiteChartEmptyState(waterTab, false)).toBe(
      SITE_CHART_EMPTY_STATE.WATER,
    );
  });
});
