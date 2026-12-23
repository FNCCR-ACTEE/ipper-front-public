import { signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import {
  LIVRAISON_ANNUAL_STATUS,
  LivraisonAnnualResponse,
  LivraisonResponse,
} from '@domains/livraisons-pdl/livraisons-pdl-types';
import { ConsommationPdlFacade } from '@features/consommation-pdl/consommation-pdl.facade';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { HistoriqueLivraisonComponent } from '../historique-livraison.component';
import { HistoriqueLivraisonAnnuelleComponent } from './historique-livraison-annuelle.component';

const normalizeSpaces = (value: string): string => value.replace(/[\u202f\u00a0]/g, ' ');

const annualLivraison = (
  overrides: Partial<LivraisonAnnualResponse>,
): LivraisonAnnualResponse => ({
  annee: 2023,
  quantite: 1800,
  statut: LIVRAISON_ANNUAL_STATUS.FILLED,
  nombreLivraisons: 2,
  ...overrides,
});

const delivery = (
  overrides: Omit<Partial<LivraisonResponse>, 'dateLivraison'> & {
    id: string;
    dateLivraison: string;
  },
): LivraisonResponse =>
  ({
    pdlId: 'pdl-1',
    quantiteLivree: 100,
    unit: 'litre',
    cout: null,
    stockAvantLivraison: null,
    createdAt: new Date(2026, 6, 9),
    updatedAt: new Date(2026, 6, 9),
    ...overrides,
  }) as unknown as LivraisonResponse;

const YEARS = [
  annualLivraison({
    annee: 2024,
    quantite: 400,
    nombreLivraisons: 1,
    statut: LIVRAISON_ANNUAL_STATUS.CURRENT_YEAR,
  }),
  annualLivraison({ annee: 2023 }),
  annualLivraison({
    annee: 2022,
    quantite: 0,
    nombreLivraisons: 0,
    statut: LIVRAISON_ANNUAL_STATUS.NO_LIVRAISON,
  }),
];

const DELIVERIES = [
  delivery({ id: 'd-2024', dateLivraison: '2024-08-03', quantiteLivree: 400 }),
  delivery({ id: 'd-2023-b', dateLivraison: '2023-09-07', quantiteLivree: 1000 }),
  delivery({ id: 'd-2023-a', dateLivraison: '2023-04-02', quantiteLivree: 800 }),
];

describe('HistoriqueLivraisonAnnuelleComponent', () => {
  let fixture: ComponentFixture<HistoriqueLivraisonAnnuelleComponent>;
  let years: ReturnType<typeof signal<LivraisonAnnualResponse[]>>;
  let deliveries: ReturnType<
    typeof signal<ActeeDataTableDataConfiguration<LivraisonResponse>[]>
  >;
  let isLoading: ReturnType<typeof signal<boolean>>;
  let annualLoading: ReturnType<typeof signal<boolean>>;
  let coefficient: ReturnType<typeof signal<number | null | undefined>>;
  let tooltip: ReturnType<typeof signal<string | null>>;
  let selectedPdl: ReturnType<typeof signal<PointDeLivraison | undefined>>;
  let canWrite: ReturnType<typeof signal<boolean>>;
  let canDelete: ReturnType<typeof signal<boolean>>;
  let editLivraison: ReturnType<typeof vi.fn>;
  let deleteLivraison: ReturnType<typeof vi.fn>;

  const bodyRows = (): HTMLTableRowElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));

  const rowFor = (id: string): HTMLTableRowElement => {
    const row = fixture.nativeElement.querySelector(`tr[data-site-id="${id}"]`);
    if (!row) {
      throw new Error(`Ligne ${id} absente`);
    }
    return row;
  };

  const cellText = (row: HTMLTableRowElement, index: number): string =>
    normalizeSpaces(row.querySelectorAll('td')[index]?.textContent?.trim() ?? '');

  const quantityText = (row: HTMLTableRowElement, index: number): string => {
    const cell = row.querySelectorAll('td')[index];
    const value =
      cell?.querySelector('.livraison-cell__value')?.textContent?.trim() ?? '';
    const unit = cell?.querySelector('.livraison-cell__unit')?.textContent?.trim() ?? '';
    return normalizeSpaces([value, unit].filter(Boolean).join(' '));
  };

  beforeEach(async () => {
    years = signal<LivraisonAnnualResponse[]>(YEARS);
    deliveries = signal(DELIVERIES.map((item) => ({ id: item.id, data: item })));
    isLoading = signal(false);
    annualLoading = signal(false);
    coefficient = signal<number | null | undefined>(10);
    tooltip = signal<string | null>('1 L de fioul = 10 kWh');
    selectedPdl = signal<PointDeLivraison | undefined>({
      id: 'pdl-1',
      unit: 'litre',
    } as PointDeLivraison);
    canWrite = signal(true);
    canDelete = signal(true);
    editLivraison = vi.fn();
    deleteLivraison = vi.fn();

    await TestBed.configureTestingModule({
      imports: [HistoriqueLivraisonAnnuelleComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: ConsommationPdlFacade,
          useValue: {
            unitPdl: signal('L'),
            annualLivraisons: years,
            annualLivraisonsIsLoading: annualLoading,
            isLoading,
            livraisonRows: deliveries,
            conversionCoefficient: coefficient,
            equivalenceTooltip: tooltip,
            selectedPdl,
            canWrite,
            canDelete,
            emptyMessage: signal('Aucun historique de livraison'),
            editLivraison,
            deleteLivraison,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HistoriqueLivraisonAnnuelleComponent);
    await fixture.whenStable();
  });

  it('should list the delivery date, the entered volume, the kWh equivalent and the detail', () => {
    const headers = Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('thead th'),
    ).map((header) => header.textContent?.trim());

    expect(headers).toEqual([
      '',
      'Date de livraison',
      'Volumes livrés en L',
      'Énergie finale en kWh',
      'Détail',
      '',
    ]);
    expect(fixture.nativeElement.querySelector('.header-info')).not.toBeNull();
  });

  it('should group deliveries under their year, newest first', () => {
    expect(bodyRows().map((row) => row.getAttribute('data-site-id'))).toEqual([
      'year-2024',
      'd-2024',
      'year-2023',
      'd-2023-b',
      'd-2023-a',
      'year-2022',
    ]);
    expect(cellText(rowFor('year-2024'), 1)).toBe('2024');
    expect(cellText(rowFor('d-2024'), 1)).toBe('03/08/2024');
    expect(cellText(rowFor('year-2024'), 4)).toBe(
      '1 livraison enregistrée (année en cours)',
    );
    expect(cellText(rowFor('year-2023'), 4)).toBe('2 livraisons enregistrées');
    expect(cellText(rowFor('d-2024'), 4)).toBe('Saisi le 09/07/2026');
  });

  it('should show the annual total and each delivery converted to kWh', () => {
    expect(quantityText(rowFor('year-2023'), 2)).toBe('1 800 L');
    expect(quantityText(rowFor('year-2023'), 3)).toBe('18 000 kWh');
    expect(quantityText(rowFor('d-2023-a'), 2)).toBe('800 L');
    expect(quantityText(rowFor('d-2023-a'), 3)).toBe('8 000 kWh');
  });

  it('should collapse a year without losing its total', async () => {
    (
      rowFor('year-2024').querySelector('td.expand-cell button') as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('tr[data-site-id="d-2024"]')).toBeNull();
    expect(quantityText(rowFor('year-2024'), 2)).toBe('400 L');
    expect(
      rowFor('year-2024').querySelector('button')?.getAttribute('aria-expanded'),
    ).toBe('false');
  });

  it('should show a dash and no chevron when the year has no delivery', () => {
    const row = rowFor('year-2022');
    const chevron = row.querySelector('td.expand-cell button');

    expect(cellText(row, 2)).toBe('—');
    expect(cellText(row, 3)).toBe('—');
    expect(cellText(row, 4)).toBe('Aucune livraison enregistrée pour 2022');
    expect(chevron?.classList.contains('none')).toBe(true);
    expect(chevron?.hasAttribute('aria-expanded')).toBe(false);
  });

  it('should repeat the entered volume and hide the coefficient when the PDL is in kWh', async () => {
    selectedPdl.set({ id: 'pdl-1', unit: 'kwh' } as PointDeLivraison);
    coefficient.set(null);
    tooltip.set(null);
    years.set([annualLivraison({ annee: 2024, quantite: 80, nombreLivraisons: 1 })]);
    deliveries.set([
      {
        id: 'kwh',
        data: delivery({
          id: 'kwh',
          dateLivraison: '2024-01-02',
          quantiteLivree: 80,
        }),
      },
    ]);
    await fixture.whenStable();

    expect(quantityText(rowFor('year-2024'), 3)).toBe('80 kWh');
    expect(quantityText(rowFor('kwh'), 3)).toBe('80 kWh');
    expect(fixture.nativeElement.querySelector('.header-info')).toBeNull();
  });

  it('should show a dash in the kWh column when no coefficient exists', async () => {
    coefficient.set(null);
    tooltip.set(null);
    await fixture.whenStable();

    expect(cellText(rowFor('d-2024'), 3)).toBe('—');
    expect(cellText(rowFor('year-2024'), 3)).toBe('—');
    expect(fixture.nativeElement.querySelector('.header-info')).toBeNull();
  });

  it('should edit and delete a delivery from the kebab menu', async () => {
    (rowFor('d-2024').querySelector('td.actions button') as HTMLButtonElement).click();
    await fixture.whenStable();
    const items = Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        '.actee-context-menu .actee-dropover-item__button',
      ),
    );

    items.find((item) => item.textContent?.trim() === 'Modifier')?.click();
    expect(editLivraison).toHaveBeenCalledWith(expect.objectContaining({ id: 'd-2024' }));

    (rowFor('d-2024').querySelector('td.actions button') as HTMLButtonElement).click();
    await fixture.whenStable();
    const reopened = Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        '.actee-context-menu .actee-dropover-item__button',
      ),
    );
    reopened.find((item) => item.textContent?.trim() === 'Supprimer')?.click();
    expect(deleteLivraison).toHaveBeenCalledWith('d-2024');
  });

  it('should render an empty state instead of an empty table', async () => {
    years.set([]);
    deliveries.set([]);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('actee-data-table')).toBeNull();
    expect(fixture.nativeElement.querySelector('.empty-state')?.textContent).toContain(
      'Aucun historique de livraison',
    );
  });

  it('should render a spinner while the history is loading', async () => {
    years.set([]);
    deliveries.set([]);
    annualLoading.set(true);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('actee-spinner')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.empty-state')).toBeNull();
  });
});

describe('HistoriqueLivraisonComponent', () => {
  it('should no longer offer the monthly/annual switch', async () => {
    await TestBed.configureTestingModule({
      imports: [HistoriqueLivraisonComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: ConsommationPdlFacade,
          useValue: {
            canWrite: signal(true),
            cardTitle: signal('Historique des livraisons'),
            addLivraison: vi.fn(),
            unitPdl: signal('L'),
            annualLivraisons: signal([]),
            annualLivraisonsIsLoading: signal(false),
            isLoading: signal(false),
            livraisonRows: signal([]),
            conversionCoefficient: signal(null),
            equivalenceTooltip: signal(null),
            selectedPdl: signal(undefined),
            canDelete: signal(true),
            emptyMessage: signal('Aucun historique de livraison'),
            editLivraison: vi.fn(),
            deleteLivraison: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(HistoriqueLivraisonComponent);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('ipper-period-switch')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Historique des livraisons');
    expect(fixture.nativeElement.textContent).not.toContain('résultats');
  });
});
