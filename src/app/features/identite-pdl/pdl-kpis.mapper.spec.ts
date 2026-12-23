import { PdlKpiResponse } from '@shared/types/pdl-kpi.types';
import { buildPdlKpis, PdlKpiBuildContext } from './pdl-kpis.mapper';

const LOCALE = 'fr-FR';

const pelletsContext: PdlKpiBuildContext = {
  isLivraisonHistory: false,
  typeEnergie: 'pellets',
  energieLabel: 'Bois - granulés (pellets) ou briquettes',
};

const fullResponse: PdlKpiResponse = {
  anneeCourante: {
    quantite: 5230.5,
    cout: 812.4,
    unite: 'kg',
    couverture: { du: '2026-01-01', au: '2026-05-31' },
  },
  dernierReleve: {
    annee: 2026,
    mois: 5,
    quantite: 1100,
    cout: 165,
    libelle: 'mai 2026',
    unite: 'kg',
  },
};

describe('buildPdlKpis', () => {
  it('builds the two cards from a full consommation response', () => {
    const vm = buildPdlKpis(fullResponse, pelletsContext, LOCALE);

    expect(vm.isLoading).toBe(false);
    expect(vm.currentYear).toBe(2026);
    expect(vm.cards.length).toBe(2);

    const [consumption, lastReading] = vm.cards;

    expect(consumption).toEqual({
      id: 'consumption',
      title: 'Consommation 2026',
      value: 5230.5,
      unit: 'kg',
      footer: 'depuis le 01/01/2026',
    });

    expect(lastReading.id).toBe('last-reading');
    expect(lastReading.title).toBe('Dernier relevé');
    expect(lastReading.value).toBe(1100);
    expect(lastReading.unit).toBe('kg');
    expect(lastReading.footer).toBe('Mai 2026');
  });

  it('uses livraison labels when isLivraisonHistory is true', () => {
    const vm = buildPdlKpis(
      fullResponse,
      { ...pelletsContext, isLivraisonHistory: true },
      LOCALE,
    );

    expect(vm.cards[0].title).toBe('Livraison 2026');
    expect(vm.cards[1].title).toBe('Dernière livraison');
  });

  it('capitalizes the dernierReleve libelle', () => {
    const vm = buildPdlKpis(fullResponse, pelletsContext, LOCALE);
    expect(vm.cards[1].footer).toBe('Mai 2026');
  });

  it('returns only the last-reading card when anneeCourante is null', () => {
    const vm = buildPdlKpis(
      { anneeCourante: null, dernierReleve: fullResponse.dernierReleve },
      pelletsContext,
      LOCALE,
    );

    expect(vm.cards.length).toBe(1);
    expect(vm.cards[0].id).toBe('last-reading');
    expect(vm.currentYear).toBe(2026);
  });

  it('returns only the annee-courante card when dernierReleve is null', () => {
    const vm = buildPdlKpis(
      { anneeCourante: fullResponse.anneeCourante, dernierReleve: null },
      pelletsContext,
      LOCALE,
    );

    expect(vm.cards.map((card) => card.id)).toEqual(['consumption']);
  });

  it('returns an empty state when both sections are null', () => {
    const vm = buildPdlKpis(
      { anneeCourante: null, dernierReleve: null },
      pelletsContext,
      LOCALE,
    );

    expect(vm.cards).toEqual([]);
    expect(vm.isLoading).toBe(false);
    expect(vm.currentYear).toBe(new Date().getFullYear());
  });

  it('converts a fioul quantity with the referential coefficient when the KPI has none', () => {
    const vm = buildPdlKpis(
      {
        anneeCourante: {
          ...fullResponse.anneeCourante!,
          quantite: 134,
          unite: 'litre',
        },
        dernierReleve: {
          ...fullResponse.dernierReleve!,
          quantite: 46,
          unite: 'litre',
        },
      },
      {
        isLivraisonHistory: true,
        typeEnergie: 'fioul_domestique',
        energieLabel: 'Fioul domestique',
        coefficient: 9.97,
      },
      LOCALE,
    );

    expect(vm.cards[0].unit).toBe('L');
    expect(vm.cards[0].footer).toBe('depuis le 01/01/2026');
    expect(vm.cards[0].equivalence?.value).toBeCloseTo(134 * 9.97);
    expect(vm.cards[0].equivalence?.tooltip).toContain('9,97');
    expect(vm.cards[1].equivalence?.value).toBeCloseTo(46 * 9.97);
  });

  it('shows the kWh equivalent under a fioul delivery total and the last delivery', () => {
    const response: PdlKpiResponse = {
      anneeCourante: {
        ...fullResponse.anneeCourante!,
        quantite: 2450,
        unite: 'litre',
      },
      dernierReleve: {
        ...fullResponse.dernierReleve!,
        quantite: 2450,
        unite: 'litre',
        dateLivraison: '2026-05-12',
      },
    };

    const vm = buildPdlKpis(
      response,
      {
        isLivraisonHistory: true,
        typeEnergie: 'fioul_domestique',
        energieLabel: 'Fioul domestique',
        coefficient: 9.97,
      },
      LOCALE,
    );

    const [total, last] = vm.cards;

    expect(total.unit).toBe('L');
    expect(total.footer).toBe('depuis le 01/01/2026');
    expect(total.equivalence).toEqual({
      value: 2450 * 9.97,
      unit: 'kWh',
      tooltip: '1 L de fioul = 9,97 kWh (coefficient de l’arrêté tertiaire).',
    });
    expect(last.footer).toBe('Le 12/05/2026');
    expect(last.equivalence?.value).toBe(2450 * 9.97);
  });

  it('shows gaz KPIs in kWh PCS with a kWh PCI equivalent', () => {
    const response: PdlKpiResponse = {
      anneeCourante: {
        ...fullResponse.anneeCourante!,
        quantite: 8820,
        unite: 'kwh',
      },
      dernierReleve: {
        ...fullResponse.dernierReleve!,
        quantite: 244,
        unite: 'kwh',
        libelle: 'août 2026',
      },
    };

    const vm = buildPdlKpis(
      response,
      {
        isLivraisonHistory: false,
        typeEnergie: 'gaz_naturel',
        energieLabel: 'Gaz naturel',
        coefficient: 0.9,
      },
      LOCALE,
    );

    const [total, last] = vm.cards;

    expect(total.unit).toBe('kWh PCS');
    expect(total.footer).toBe('depuis le 01/01/2026');
    expect(total.equivalence?.unit).toBe('kWh PCI');
    expect(total.equivalence?.value).toBeCloseTo(8820 * 0.9);
    expect(total.equivalence?.tooltip).toContain('1 kWh PCS = 0,9 kWh PCI.');
    expect(last.unit).toBe('kWh PCS');
    expect(last.footer).toBe('Août 2026');
    expect(last.equivalence?.unit).toBe('kWh PCI');
    expect(last.equivalence?.value).toBeCloseTo(244 * 0.9);
  });

  it('describes heat and cold networks with their regulatory coefficient', () => {
    const heat = buildPdlKpis(
      {
        anneeCourante: {
          ...fullResponse.anneeCourante!,
          unite: 'kwh',
        },
        dernierReleve: null,
      },
      {
        isLivraisonHistory: false,
        typeEnergie: 'rcu',
        energieLabel: 'Réseau de chaleur urbain',
        coefficient: 0.77,
      },
      LOCALE,
    );
    const cold = buildPdlKpis(
      {
        anneeCourante: {
          ...fullResponse.anneeCourante!,
          unite: 'kwh',
        },
        dernierReleve: null,
      },
      {
        isLivraisonHistory: false,
        typeEnergie: 'rfu',
        energieLabel: 'Réseau de froid urbain',
        coefficient: 0.25,
      },
      LOCALE,
    );

    expect(heat.cards[0].equivalence?.tooltip).toContain(
      '1 kWh de réseau de chaleur = 0,77 kWh.',
    );
    expect(cold.cards[0].equivalence?.tooltip).toContain(
      '1 kWh de réseau de froid = 0,25 kWh.',
    );
    expect(heat.cards[0].unit).toBe('kWh');
  });

  it('keeps electricity unchanged even when a referential coefficient exists', () => {
    const vm = buildPdlKpis(
      {
        anneeCourante: {
          ...fullResponse.anneeCourante!,
          unite: 'kwh',
        },
        dernierReleve: {
          ...fullResponse.dernierReleve!,
          unite: 'kwh',
        },
      },
      {
        isLivraisonHistory: false,
        typeEnergie: 'electricite',
        energieLabel: 'Électricité',
        coefficient: 1,
      },
      LOCALE,
    );

    expect(vm.cards[0].equivalence).toBeUndefined();
    expect(vm.cards[0].footer).toBe('depuis le 01/01/2026');
    expect(vm.cards[0].unit).toBe('kWh');
    expect(vm.cards[1].equivalence).toBeUndefined();
    expect(vm.cards[1].footer).toBe('Mai 2026');
  });

  it('hides the kWh line for a delivered energy entered in kWh, coal, or a missing coefficient', () => {
    const deliveredKwh = buildPdlKpis(
      {
        anneeCourante: {
          ...fullResponse.anneeCourante!,
          unite: 'kwh',
        },
        dernierReleve: null,
      },
      {
        isLivraisonHistory: true,
        typeEnergie: 'pellets',
        energieLabel: 'Pellets',
        coefficient: 1,
      },
      LOCALE,
    );
    const coal = buildPdlKpis(
      {
        anneeCourante: {
          ...fullResponse.anneeCourante!,
          unite: 'kg',
        },
        dernierReleve: null,
      },
      {
        isLivraisonHistory: true,
        typeEnergie: 'charbon_agglomeres_briquettes',
        energieLabel: 'Charbon',
        coefficient: 8.889,
      },
      LOCALE,
    );
    const withoutCoefficient = buildPdlKpis(
      {
        anneeCourante: {
          ...fullResponse.anneeCourante!,
          unite: 'm3',
        },
        dernierReleve: null,
      },
      {
        isLivraisonHistory: true,
        typeEnergie: 'gaz_naturel_liquefie',
        energieLabel: 'Gaz naturel liquéfié',
      },
      LOCALE,
    );

    expect(deliveredKwh.cards[0].equivalence).toBeUndefined();
    expect(deliveredKwh.cards[0].footer).toBe('depuis le 01/01/2026');
    expect(coal.cards[0].equivalence).toBeUndefined();
    expect(withoutCoefficient.cards[0].equivalence).toBeUndefined();
    expect(withoutCoefficient.equivalenceUnavailable).toBe(false);
  });

  it('signale une équivalence indisponible quand le référentiel a échoué', () => {
    const fioul = buildPdlKpis(
      {
        anneeCourante: {
          ...fullResponse.anneeCourante!,
          quantite: 134,
          unite: 'litre',
        },
        dernierReleve: null,
      },
      {
        isLivraisonHistory: true,
        typeEnergie: 'fioul_domestique',
        energieLabel: 'Fioul domestique',
        coefficient: undefined,
        referentialUnavailable: true,
      },
      LOCALE,
    );
    const electricite = buildPdlKpis(
      {
        anneeCourante: { ...fullResponse.anneeCourante!, unite: 'kwh' },
        dernierReleve: null,
      },
      {
        isLivraisonHistory: false,
        typeEnergie: 'electricite',
        energieLabel: 'Électricité',
        coefficient: undefined,
        referentialUnavailable: true,
      },
      LOCALE,
    );

    expect(fioul.cards[0].equivalence).toBeUndefined();
    expect(fioul.cards[0].footer).toBe('depuis le 01/01/2026');
    expect(fioul.equivalenceUnavailable).toBe(true);
    expect(electricite.equivalenceUnavailable).toBe(false);
  });
});
