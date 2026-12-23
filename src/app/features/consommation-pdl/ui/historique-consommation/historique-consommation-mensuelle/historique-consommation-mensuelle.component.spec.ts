import { computed, signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import {
  CONSOMMATION_STATUS,
  ConsommationStatus,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { consommationResponseMock } from '@domains/consommations-pdl/consommations-pdl.mock';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import {
  ConsommationFilterOption,
  ConsommationFilters,
  ConsommationSourceFilterOption,
  EMPTY_CONSOMMATION_FILTERS,
} from '@features/consommation-pdl/model/consommation-filters.model';
import { ConsommationMensuelleRow } from '@features/consommation-pdl/model/consommation-pdl.types';
import {
  buildConsommationMensuelleRow,
  ConsommationRowContext,
} from '@features/consommation-pdl/model/consommation-source.mapper';
import { HistoriqueConsommationMensuelleComponent } from './historique-consommation-mensuelle.component';

const CONTEXT: ConsommationRowContext = {
  unit: 'kWh',
  isConnectedDistributor: true,
  connectedDistributorLabel: 'Enedis',
  canWrite: true,
  canDelete: true,
};

const row = (
  overrides: Parameters<typeof consommationResponseMock>[0],
): ActeeDataTableDataConfiguration<ConsommationMensuelleRow> => {
  const entity = consommationResponseMock(overrides);
  return {
    id: entity.id,
    data: buildConsommationMensuelleRow({ kind: 'consommation', item: entity }, CONTEXT),
  };
};

const enAttenteRow = (period: {
  annee: number;
  mois: number;
}): ActeeDataTableDataConfiguration<ConsommationMensuelleRow> => ({
  id: `en-attente-${period.annee}-${period.mois}`,
  data: buildConsommationMensuelleRow({ kind: 'enAttente', period }, CONTEXT),
});

const ATTENTE_ROW_ID = 'en-attente-2023-4';

const ROWS = [
  row({
    id: 'api',
    mois: 1,
    statut: CONSOMMATION_STATUS.API,
    consommation: null,
    consommationApi: 3450,
    apiUpdatedAt: '2025-03-12T04:00:00Z',
  }),
  row({
    id: 'conflit',
    mois: 2,
    statut: CONSOMMATION_STATUS.CONFLICT,
    consommation: 6430,
    consommationApi: 6500,
    saisieUserName: 'A. Kostanov',
    conflit: { valeurManuelle: 6430, valeurApi: 6500 },
  }),
  row({
    id: 'manuelle',
    mois: 3,
    statut: CONSOMMATION_STATUS.MANUAL,
    consommation: 4660,
  }),
  enAttenteRow({ annee: 2023, mois: 4 }),
  row({
    id: 'correction',
    mois: 5,
    statut: CONSOMMATION_STATUS.MANUAL_CORRECTION,
    consommation: 2430,
    consommationApi: 5100,
    selectionUserName: 'A. Kostanov',
    selectionAt: '2026-05-08T09:00:00Z',
  }),
];

describe('HistoriqueConsommationMensuelleComponent', () => {
  let fixture: ComponentFixture<HistoriqueConsommationMensuelleComponent>;
  let consommationRows: ReturnType<
    typeof signal<ActeeDataTableDataConfiguration<ConsommationMensuelleRow>[]>
  >;
  let consommationFilters: ReturnType<typeof signal<ConsommationFilters>>;
  let facade: {
    unitPdl: ReturnType<typeof signal<string>>;
    canWrite: ReturnType<typeof signal<boolean>>;
    filteredConsommationRows: typeof consommationRows;
    consommationFilters: typeof consommationFilters;
    consommationYearFilter: ReturnType<typeof computed<number[]>>;
    consommationMonthFilter: ReturnType<typeof computed<number[]>>;
    consommationSourceFilter: ReturnType<typeof computed<ConsommationStatus[]>>;
    isConnectedDistributor: ReturnType<typeof signal<boolean>>;
    energieFinaleKind: ReturnType<typeof signal<'gaz' | 'reseau' | 'none'>>;
    equivalenceTooltip: ReturnType<typeof signal<string | null>>;
    availableConsommationYears: ReturnType<typeof signal<ConsommationFilterOption[]>>;
    availableConsommationMonths: ReturnType<typeof signal<ConsommationFilterOption[]>>;
    availableConsommationSources: ReturnType<
      typeof signal<ConsommationSourceFilterOption[]>
    >;
    setConsommationYearFilter: ReturnType<typeof vi.fn>;
    setConsommationMonthFilter: ReturnType<typeof vi.fn>;
    setConsommationSourceFilter: ReturnType<typeof vi.fn>;
    editConsommation: ReturnType<typeof vi.fn>;
    deleteConsommation: ReturnType<typeof vi.fn>;
    deleteManualEntry: ReturnType<typeof vi.fn>;
    createCorrection: ReturnType<typeof vi.fn>;
    editCorrection: ReturnType<typeof vi.fn>;
    restoreApiValue: ReturnType<typeof vi.fn>;
    createManualEntry: ReturnType<typeof vi.fn>;
    resolveConflict: ReturnType<typeof vi.fn>;
  };

  const bodyRows = (): HTMLTableRowElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));

  const rowFor = (id: string): HTMLTableRowElement =>
    bodyRows()[consommationRows().findIndex((r) => r.id === id)];

  const openMenu = async (rowId: string): Promise<HTMLButtonElement[]> => {
    (rowFor(rowId).querySelector('td.actions button') as HTMLButtonElement).click();
    await fixture.whenStable();
    return Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        '.actee-context-menu .actee-dropover-item__button',
      ),
    );
  };

  const menuItem = async (rowId: string, label: string): Promise<HTMLButtonElement> => {
    const items = await openMenu(rowId);
    const item = items.find((element) => element.textContent?.trim() === label);
    if (!item) {
      throw new Error(`Action « ${label} » absente du menu de la ligne ${rowId}`);
    }
    return item;
  };

  const host = (): HTMLElement => fixture.nativeElement;

  const headerCells = (): HTMLTableCellElement[] =>
    Array.from(host().querySelectorAll<HTMLTableCellElement>('thead th'));

  const headerFilter = (column: string): HTMLButtonElement | null =>
    host().querySelector<HTMLButtonElement>(
      `button[aria-label^="Filtrer par ${column}"]`,
    );

  beforeEach(async () => {
    consommationRows =
      signal<ActeeDataTableDataConfiguration<ConsommationMensuelleRow>[]>(ROWS);
    consommationFilters = signal<ConsommationFilters>(EMPTY_CONSOMMATION_FILTERS);
    facade = {
      unitPdl: signal('kWh'),
      energieFinaleKind: signal<'gaz' | 'reseau' | 'none'>('none'),
      equivalenceTooltip: signal<string | null>(null),
      canWrite: signal(true),
      filteredConsommationRows: consommationRows,
      consommationFilters,
      consommationYearFilter: computed(() => consommationFilters().annees),
      consommationMonthFilter: computed(() => consommationFilters().mois),
      consommationSourceFilter: computed(() => consommationFilters().statuts),
      isConnectedDistributor: signal(true),
      availableConsommationYears: signal<ConsommationFilterOption[]>([
        { value: 2023, label: '2023' },
      ]),
      availableConsommationMonths: signal<ConsommationFilterOption[]>([
        { value: 1, label: 'Janvier' },
        { value: 2, label: 'Février' },
      ]),
      availableConsommationSources: signal<ConsommationSourceFilterOption[]>([
        { value: CONSOMMATION_STATUS.CONFLICT, label: 'Conflit' },
        { value: CONSOMMATION_STATUS.API, label: 'Enedis' },
      ]),
      setConsommationYearFilter: vi.fn(),
      setConsommationMonthFilter: vi.fn(),
      setConsommationSourceFilter: vi.fn(),
      editConsommation: vi.fn(),
      deleteConsommation: vi.fn(),
      deleteManualEntry: vi.fn(),
      createCorrection: vi.fn(),
      editCorrection: vi.fn(),
      restoreApiValue: vi.fn(),
      createManualEntry: vi.fn(),
      resolveConflict: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [HistoriqueConsommationMensuelleComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: ConsommationPdlFacade, useValue: facade },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HistoriqueConsommationMensuelleComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    document.querySelector('.cdk-overlay-container')?.remove();
  });

  describe('column filters', () => {
    it('should scope every header cell to its column', () => {
      const headers = headerCells();

      expect(headers).toHaveLength(6);
      expect(headers.every((th) => th.getAttribute('scope') === 'col')).toBe(true);
      expect(headers.map((th) => th.textContent?.trim())).toEqual([
        'Année',
        'Mois',
        'Consommation en kWh',
        'Source',
        'Détail',
        '',
      ]);
    });

    it('should show entered kWh PCS and final kWh PCI side by side for gas', async () => {
      facade.energieFinaleKind.set('gaz');
      facade.equivalenceTooltip.set('1 kWh PCS = 0,9 kWh PCI.');
      consommationRows.set([
        {
          id: 'gaz',
          data: buildConsommationMensuelleRow(
            {
              kind: 'consommation',
              item: consommationResponseMock({
                id: 'gaz',
                consommation: 8800,
                facteurKwh: 0.9,
                quantiteKwh: 7920,
              }),
            },
            { ...CONTEXT, unit: 'kWh PCS', showEnergieFinale: true },
          ),
        },
      ]);
      await fixture.whenStable();

      const headers = headerCells().map((cell) =>
        cell.textContent?.replace(/\s+/g, ' ').trim(),
      );
      expect(headers).toEqual([
        'Année',
        'Mois',
        'Consommation kWh PCS',
        'Énergie finale en kWh PCI',
        'Source',
        'Détail',
        '',
      ]);
      expect(host().querySelector('.header-info')?.getAttribute('aria-label')).toBe(
        'Coefficient appliqué',
      );
      const cells = Array.from(bodyRows()[0].querySelectorAll('td'));
      expect(cells[2].textContent).toContain('kWh PCS');
      expect(cells[3].textContent?.replace(/\s/g, '')).toContain('7920');
      expect(cells[3].textContent).toContain('kWh PCI');
      expect(
        host()
          .querySelector('actee-data-table')
          ?.classList.contains('historique-consommation-data-table--with-finale'),
      ).toBe(true);
      expect(cells[6].querySelector('button')).not.toBeNull();
    });

    it('should apply the heat-network coefficient in the kWh column', async () => {
      facade.energieFinaleKind.set('reseau');
      facade.equivalenceTooltip.set('1 kWh de réseau de chaleur = 0,77 kWh.');
      consommationRows.set([
        {
          id: 'rcu',
          data: buildConsommationMensuelleRow(
            {
              kind: 'consommation',
              item: consommationResponseMock({
                id: 'rcu',
                consommation: 1000,
                facteurKwh: 0.77,
                quantiteKwh: 770,
              }),
            },
            { ...CONTEXT, displayFinalEnergy: true },
          ),
        },
      ]);
      await fixture.whenStable();

      expect(headerCells()).toHaveLength(6);
      expect(headerCells()[2].textContent).toContain('Consommation en kWh');
      expect(host().querySelector('.header-info')).toBeTruthy();
      expect(bodyRows()[0].textContent?.replace(/\s/g, '')).toContain('770');
      expect(bodyRows()[0].textContent).not.toContain('kWh PCI');
    });

    const filterTriggers = (): (string | null)[] =>
      Array.from(host().querySelectorAll<HTMLButtonElement>('thead th button')).map(
        (button) => button.getAttribute('aria-label'),
      );

    it('should offer a filter on the Année, Mois and Source columns', () => {
      expect(filterTriggers()).toEqual([
        'Filtrer par année',
        'Filtrer par mois',
        'Filtrer par source',
      ]);
    });

    it('should not offer the Source filter without a connected distributor', async () => {
      facade.isConnectedDistributor.set(false);
      await fixture.whenStable();

      expect(filterTriggers()).toEqual(['Filtrer par année', 'Filtrer par mois']);
    });

    it('should forward the source selection to the facade', async () => {
      headerFilter('source')?.click();
      await fixture.whenStable();
      const option = Array.from(
        document.querySelectorAll<HTMLElement>('[role="option"]'),
      ).find((element) => element.textContent?.trim() === 'Conflit');
      option?.click();
      await fixture.whenStable();

      expect(facade.setConsommationSourceFilter).toHaveBeenCalledWith([
        CONSOMMATION_STATUS.CONFLICT,
      ]);
    });

    it('should highlight the header of the column whose filter is open', async () => {
      const highlighted = (): boolean[] =>
        headerCells().map((th) => th.classList.contains('is-filtering'));

      headerFilter('mois')?.click();
      await fixture.whenStable();
      expect(highlighted()).toEqual([false, true, false, false, false, false]);

      headerFilter('mois')?.click();
      await fixture.whenStable();
      expect(highlighted()).toEqual([false, false, false, false, false, false]);
    });

    it('should forward the month selection to the facade', async () => {
      headerFilter('mois')?.click();
      await fixture.whenStable();
      const option = Array.from(
        document.querySelectorAll<HTMLElement>('[role="option"]'),
      ).find((element) => element.textContent?.trim() === 'Février');
      option?.click();
      await fixture.whenStable();

      expect(facade.setConsommationMonthFilter).toHaveBeenCalledWith([2]);
    });

    it('should keep the filter open while the selection updates the headers', async () => {
      facade.setConsommationMonthFilter.mockImplementation((mois: number[]) =>
        consommationFilters.update((filters) => ({ ...filters, mois })),
      );
      const monthOption = (label: string): HTMLElement | undefined =>
        Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
          (element) => element.textContent?.trim() === label,
        );

      headerFilter('mois')?.click();
      await fixture.whenStable();
      monthOption('Janvier')?.click();
      await fixture.whenStable();
      monthOption('Février')?.click();
      await fixture.whenStable();

      expect(consommationFilters().mois).toEqual([1, 2]);
      expect(headerFilter('mois')?.getAttribute('aria-expanded')).toBe('true');
      expect(monthOption('Février')?.getAttribute('aria-selected')).toBe('true');
    });

    it('should clear only the filters of the opened column', async () => {
      consommationFilters.set({
        annees: [2023],
        mois: [1],
        statuts: [CONSOMMATION_STATUS.CONFLICT],
      });
      await fixture.whenStable();

      headerFilter('année')?.click();
      await fixture.whenStable();
      document
        .querySelector<HTMLButtonElement>('button[aria-label^="Tout effacer"]')
        ?.click();

      expect(facade.setConsommationYearFilter).toHaveBeenCalledWith([]);
      expect(facade.setConsommationMonthFilter).not.toHaveBeenCalled();
      expect(facade.setConsommationSourceFilter).not.toHaveBeenCalled();
    });

    it('should tell when no consumption matches the filters', async () => {
      consommationRows.set([]);
      await fixture.whenStable();

      expect(host().querySelector('tbody')?.textContent).toContain(
        'Aucune consommation ne correspond aux filtres',
      );
    });
  });

  it('should render one row per consumption', () => {
    expect(bodyRows()).toHaveLength(ROWS.length);
  });

  it('should tag every row with the label matching its status', () => {
    const labels = bodyRows().map((tr) =>
      tr.querySelector('.source-badge__label')?.textContent?.trim(),
    );

    expect(labels).toEqual([
      'Enedis',
      'Conflit',
      'Saisie manuelle',
      'En attente Enedis',
      'Correction manuelle',
    ]);
  });

  it('should render a dash in both cells when awaiting the distributor', () => {
    const cells = rowFor(ATTENTE_ROW_ID).querySelectorAll('td');

    expect(cells[2].textContent?.trim()).toBe('-');
    expect(cells[4].textContent?.trim()).toBe('-');
  });

  it('should strike the discarded value of a manual correction', () => {
    const discarded = rowFor('correction').querySelector('.consommation-line--ecartee');

    // U+202F : séparateur de milliers de la locale fr-FR, appliqué par le pipe.
    expect(discarded?.querySelector('.consommation-line__value')?.textContent).toBe(
      '5 100',
    );
  });

  it('should show both conflicting values without striking either', () => {
    const conflitRow = rowFor('conflit');

    expect(conflitRow.querySelectorAll('.consommation-line--concurrente')).toHaveLength(
      2,
    );
    expect(conflitRow.querySelector('.consommation-line--ecartee')).toBeNull();
  });

  it('should mark the conflict row cells so they can be highlighted', () => {
    expect(rowFor('conflit').querySelectorAll('td.is-conflict')).toHaveLength(6);
    expect(rowFor('api').querySelector('td.is-conflict')).toBeNull();
  });

  it('should offer Résoudre on the conflict row only, and the actions menu elsewhere', () => {
    const actionLabels = bodyRows().map((tr) =>
      tr.querySelector('td.actions button')?.getAttribute('aria-label'),
    );

    expect(actionLabels[1]).toBe('Résoudre le conflit de Février 2023');
    expect(actionLabels.filter((label) => label?.startsWith('Résoudre'))).toHaveLength(1);
    expect(actionLabels.filter((label) => label?.startsWith('Actions sur'))).toHaveLength(
      4,
    );
  });

  it('should open the arbitration modal on Résoudre', () => {
    (rowFor('conflit').querySelector('td.actions button') as HTMLButtonElement).click();

    expect(facade.resolveConflict).toHaveBeenCalledWith(
      consommationRows().find((r) => r.id === 'conflit')?.data.entity,
    );
  });

  it('should list the actions matching the row status in the menu', async () => {
    const items = await openMenu('api');

    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Saisir une correction',
    ]);
  });

  it('should open the replacement modal on Saisir une correction', async () => {
    (await menuItem('api', 'Saisir une correction')).click();

    expect(facade.createCorrection).toHaveBeenCalledWith(
      consommationRows().find((r) => r.id === 'api')?.data.entity,
    );
  });

  it('should open the edit modal on Modifier la saisie', async () => {
    (await menuItem('manuelle', 'Modifier la saisie')).click();

    expect(facade.editConsommation).toHaveBeenCalledWith(
      consommationRows().find((r) => r.id === 'manuelle')?.data.entity,
    );
  });

  it('should offer the manual entry as the only action while awaiting the distributor', async () => {
    const items = await openMenu(ATTENTE_ROW_ID);

    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Saisir une valeur manuelle',
    ]);
  });

  it('should target the period, not an entity, on Saisir une valeur manuelle', async () => {
    (await menuItem(ATTENTE_ROW_ID, 'Saisir une valeur manuelle')).click();

    expect(facade.createManualEntry).toHaveBeenCalledWith({ annee: 2023, mois: 4 });
  });

  it('should list both manual entry actions on a manual row', async () => {
    const items = await openMenu('manuelle');

    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Modifier la saisie',
      'Supprimer la saisie',
    ]);
  });

  it('should ask to clear the manual entry on Supprimer la saisie', async () => {
    (await menuItem('manuelle', 'Supprimer la saisie')).click();

    expect(facade.deleteManualEntry).toHaveBeenCalledWith(
      consommationRows().find((r) => r.id === 'manuelle')?.data.entity,
    );
    expect(facade.deleteConsommation).not.toHaveBeenCalled();
  });

  it('should list both correction actions on a corrected row', async () => {
    const items = await openMenu('correction');

    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Modifier la correction',
      'Rétablir la valeur Enedis',
    ]);
  });

  it('should open the edit modal on Modifier la correction', async () => {
    (await menuItem('correction', 'Modifier la correction')).click();

    expect(facade.editCorrection).toHaveBeenCalledWith(
      consommationRows().find((r) => r.id === 'correction')?.data.entity,
    );
  });

  it('should restore the telemetered value on Rétablir la valeur Enedis', async () => {
    (await menuItem('correction', 'Rétablir la valeur Enedis')).click();

    expect(facade.restoreApiValue).toHaveBeenCalledWith(
      consommationRows().find((r) => r.id === 'correction')?.data.entity,
    );
  });

  describe('pdl without a connected distributor', () => {
    const entity = consommationResponseMock({ id: 'sans-distributeur', mois: 7 });

    beforeEach(async () => {
      consommationRows.set([
        {
          id: entity.id,
          data: buildConsommationMensuelleRow(
            { kind: 'consommation', item: entity },
            {
              ...CONTEXT,
              isConnectedDistributor: false,
              connectedDistributorLabel: '',
            },
          ),
        },
      ]);
      await fixture.whenStable();
    });

    it('should open the edit modal on Modifier', async () => {
      (await menuItem(entity.id, 'Modifier')).click();

      expect(facade.editConsommation).toHaveBeenCalledWith(entity);
    });

    it('should ask to delete the consumption on Supprimer', async () => {
      (await menuItem(entity.id, 'Supprimer')).click();

      expect(facade.deleteConsommation).toHaveBeenCalledWith(entity.id);
    });
  });

  it('should hide the menu button when the user may neither write nor delete', async () => {
    const entity = consommationResponseMock({ id: 'readonly', mois: 6 });
    consommationRows.set([
      {
        id: entity.id,
        data: buildConsommationMensuelleRow(
          { kind: 'consommation', item: entity },
          { ...CONTEXT, canWrite: false, canDelete: false },
        ),
      },
    ]);
    await fixture.whenStable();

    expect(rowFor(entity.id).querySelector('td.actions button')).toBeNull();
  });

  describe('accessibility', () => {
    it('should qualify the discarded value for screen readers, before the value itself', () => {
      const discarded = rowFor('correction').querySelector('.consommation-line--ecartee');

      expect(discarded?.firstElementChild?.className).toContain('sr-only');
      expect(discarded?.firstElementChild?.textContent).toBe('Valeur écartée : ');
    });

    it('should expose the source tooltip as text, the bubble existing only on hover', () => {
      const badge = rowFor('api').querySelector('actee-badge');

      expect(badge?.querySelector('.sr-only')?.textContent).toContain(
        'Valeur télérelevée transmise par Enedis.',
      );
    });

    it('should not render an empty screen-reader text when the tag has no tooltip', async () => {
      const entity = consommationResponseMock({
        id: 'manuelle-sans-distributeur',
        statut: CONSOMMATION_STATUS.MANUAL,
        consommation: 4660,
      });
      consommationRows.set([
        {
          id: entity.id,
          data: buildConsommationMensuelleRow(
            { kind: 'consommation', item: entity },
            {
              ...CONTEXT,
              isConnectedDistributor: false,
              connectedDistributorLabel: '',
            },
          ),
        },
      ]);
      await fixture.whenStable();

      const badge = rowFor(entity.id).querySelector('actee-badge');

      expect(badge?.querySelector('.sr-only')).toBeNull();
      expect(badge?.textContent).toContain('Saisie manuelle');
    });

    it('should give every row action a distinct accessible name', () => {
      const labels = bodyRows().map((tr) =>
        tr.querySelector('td.actions button')?.getAttribute('aria-label'),
      );

      expect(labels.every((label) => !!label)).toBe(true);
      expect(new Set(labels).size).toBe(labels.length);
    });
  });
});
