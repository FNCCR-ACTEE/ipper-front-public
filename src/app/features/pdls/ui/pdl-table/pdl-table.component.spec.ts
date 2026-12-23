import { Component, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { Router } from '@angular/router';

import { PdlListFacade } from '@features/pdls/pdl-list.facade';
import {
  installVirtualScrollViewport,
  uninstallVirtualScrollViewport,
} from '@testing/virtual-scroll';
import { OpStore } from '../../../../domains/op/op.store';
import { PdlTableComponent } from './pdl-table.component';

// Mock Router
const mockRouter = {
  navigate: vi.fn(),
};

// Mock OpSignalStore
const mockOpStore = {
  selectedOpId: signal('test-op-id' as string | null),
};

// Mock PdlListFacade (table uses filteredPdlList, typeEnergiesValue, pdlLength, pdlListResourceIsLoading, onAddPdl, sortValue, sortTogglesActive, setSimpleSorting)
const mockPdlListFacade = {
  filteredPdlList: signal([] as unknown[]),
  typeEnergiesValue: signal(undefined as unknown),
  pdlLength: signal(0),
  pdlListResourceIsLoading: signal(false),
  sortValue: signal({
    active: null as string | null,
    direction: 'asc' as 'asc' | 'desc',
  }),
  sortTogglesActive: signal(true),
  onAddPdl: vi.fn(),
  setSimpleSorting: vi.fn(),
  canWrite: signal(true),
};

// Mock data
const mockPdlWithSiteAndDistribution = {
  id: '1',
  opId: 'test-op-id',
  typeRattachement: 'sites_batiments',
  typeEnergie: 'electricite',
  pdlIdentifier: '01234567891548',
  pdlIdentifierStatus: 'OK',
  customIdentifier: '',
  customIdentifierStatus: 'MISSING_OPTIONAL',
  energieLabel: 'Électricité',
  iconTypeEnergieName: 'electricity',
  distributeur: 'enedis',
  distribution: {
    items: [
      {
        siteId: '1',
        siteName: 'Hôtel de ville',
        percentage: 90,
        batiments: [
          { batimentId: '1', batimentName: 'Bâtiment A', percentage: 60 },
          { batimentId: '2', batimentName: 'Bâtiment B', percentage: 40 },
        ],
      },
    ],
  },
  lastDataUpdate: '2025-01-15',
  mandatStatus: 'not_applicable',
};

const mockPdlWithSiteNoDistribution = {
  id: '2',
  opId: 'test-op-id',
  typeRattachement: 'sites_batiments',
  typeEnergie: 'gaz_reseau',
  pdlIdentifier: '',
  pdlIdentifierStatus: 'MISSING_MANDATORY',
  customIdentifier: '',
  customIdentifierStatus: 'MISSING_OPTIONAL',
  energieLabel: 'Gaz',
  iconTypeEnergieName: 'gaz-generic',
  distributeur: null,
  distribution: {
    items: [
      {
        siteId: '2',
        siteName: 'Mairie annexe',
        percentage: 100,
        batiments: [],
      },
    ],
  },
  lastDataUpdate: '2025-01-10',
  mandatStatus: 'not_applicable',
};

const mockPdlHorsReseauWithCustomIdentifier = {
  id: '3',
  opId: 'test-op-id',
  typeRattachement: 'sites_batiments',
  typeEnergie: 'fioul_domestique',
  pdlIdentifier: '',
  pdlIdentifierStatus: 'MISSING_OPTIONAL',
  customIdentifier: 'Cuve principale',
  customIdentifierStatus: 'OK',
  energieLabel: 'Fioul',
  iconTypeEnergieName: 'fuel-generic',
  distributeur: null,
  distribution: {
    items: [
      {
        siteId: '3',
        siteName: 'Entrepôt',
        percentage: 100,
        batiments: [{ batimentId: '3', batimentName: 'Bâtiment A', percentage: 100 }],
      },
    ],
  },
  lastDataUpdate: '2025-01-05',
  mandatStatus: 'not_applicable',
};

const mockPdlHorsReseauWithoutCustomIdentifier = {
  id: '4',
  opId: 'test-op-id',
  typeRattachement: 'sites_batiments',
  typeEnergie: 'fioul_domestique',
  pdlIdentifier: '',
  pdlIdentifierStatus: 'MISSING_OPTIONAL',
  customIdentifier: '',
  customIdentifierStatus: 'MISSING_MANDATORY',
  energieLabel: 'Fioul',
  iconTypeEnergieName: 'fuel-generic',
  distributeur: null,
  distribution: {
    items: [
      {
        siteId: '4',
        siteName: 'Dépôt',
        percentage: 100,
        batiments: [{ batimentId: '4', batimentName: 'Bâtiment A', percentage: 100 }],
      },
    ],
  },
  lastDataUpdate: null,
  mandatStatus: 'not_applicable',
};

const mockPdlMultiSites = {
  id: '5',
  opId: 'test-op-id',
  typeRattachement: 'sites_batiments',
  typeEnergie: 'electricite',
  pdlIdentifier: '24534567891345',
  pdlIdentifierStatus: 'OK',
  customIdentifier: 'Compteur Lycée',
  customIdentifierStatus: 'OK',
  energieLabel: 'Électricité',
  iconTypeEnergieName: 'electricity',
  distributeur: null,
  distribution: {
    items: [
      {
        siteId: '5a',
        siteName: 'Médiathèque Jean Berlioz',
        percentage: 80,
        batiments: [],
      },
      {
        siteId: '5b',
        siteName: 'Hôtel de ville',
        percentage: 20,
        batiments: [],
      },
    ],
  },
  lastDataUpdate: '2025-08-13',
  mandatStatus: 'not_applicable',
};

const mockOrphanPdl = {
  id: '6',
  opId: 'test-op-id',
  typeRattachement: 'sites_batiments',
  typeEnergie: 'electricite',
  pdlIdentifier: '30123456789012',
  pdlIdentifierStatus: 'OK',
  customIdentifier: '',
  customIdentifierStatus: 'MISSING_OPTIONAL',
  energieLabel: 'Électricité',
  iconTypeEnergieName: 'electricity',
  distributeur: null,
  distribution: {
    items: [],
  },
  lastDataUpdate: '2025-02-01',
  mandatStatus: 'not_applicable',
};

const mockEclairagePdl = {
  ...mockOrphanPdl,
  id: '7',
  typeRattachement: 'armoire_eclairage',
  rattachementLabel: 'Armoire du port',
  isRattachementMissing: false,
};

const mockEclairagePdlWithoutName = {
  ...mockEclairagePdl,
  id: '8',
  rattachementLabel: 'Manquant',
  isRattachementMissing: true,
};

const mockPdlList = [
  mockPdlWithSiteAndDistribution,
  mockPdlWithSiteNoDistribution,
  mockPdlHorsReseauWithCustomIdentifier,
  mockPdlHorsReseauWithoutCustomIdentifier,
  mockPdlMultiSites,
  mockOrphanPdl,
  mockEclairagePdl,
  mockEclairagePdlWithoutName,
];

// Test host component
@Component({
  selector: 'ipper-test-host',
  imports: [PdlTableComponent],
  template: `<ipper-pdl-table />`,
})
class TestHostComponent {}

describe('PdlTableComponent - With data', () => {
  let component: TestHostComponent;
  let fixture: ComponentFixture<TestHostComponent>;

  afterEach(() => {
    uninstallVirtualScrollViewport();
  });

  beforeEach(async () => {
    installVirtualScrollViewport();
    mockRouter.navigate.mockClear();
    mockPdlListFacade.onAddPdl.mockClear();
    mockPdlListFacade.setSimpleSorting.mockClear();

    (
      mockPdlListFacade as {
        filteredPdlList: ReturnType<typeof signal>;
      }
    ).filteredPdlList = signal(mockPdlList);
    (
      mockPdlListFacade as {
        pdlLength: ReturnType<typeof signal>;
      }
    ).pdlLength = signal(mockPdlList.length);
    (
      mockPdlListFacade as {
        typeEnergiesValue: ReturnType<typeof signal>;
      }
    ).typeEnergiesValue = signal(undefined);
    (
      mockPdlListFacade as {
        pdlListResourceIsLoading: ReturnType<typeof signal>;
      }
    ).pdlListResourceIsLoading = signal(false);
    (
      mockPdlListFacade as {
        sortValue: ReturnType<typeof signal>;
      }
    ).sortValue = signal({
      active: null,
      direction: 'asc',
    });
    (
      mockPdlListFacade as {
        sortTogglesActive: ReturnType<typeof signal>;
      }
    ).sortTogglesActive = signal(true);

    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: Router, useValue: mockRouter },
        { provide: OpStore, useValue: mockOpStore },
        { provide: PdlListFacade, useValue: mockPdlListFacade },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display curtain with loader', () => {
    const curtain = getCurtain(fixture);
    const loader = getLoader(fixture);

    expect(curtain, 'Curtain should be present').toBeTruthy();
    expect(
      curtain?.classList.contains('closed'),
      'Curtain should have "closed" class when not loading',
    ).toBe(true);
    expect(loader, 'Loader should be present inside curtain').toBeTruthy();
  });

  it('should display data table when data exists', () => {
    const dataTable = getDataTable(fixture);

    expect(dataTable, 'Data table should be visible when data exists').toBeTruthy();
  });

  it('should not display empty state when data exists', () => {
    const emptyState = getEmptyState(fixture);

    expect(emptyState, 'Empty state should not be visible').toBeNull();
  });

  it('should display energy icon and label in first column', () => {
    const firstRow = fixture.nativeElement.querySelector('tbody tr td');
    const energyIcon = firstRow?.querySelector('actee-icon-energy');
    const energyText = firstRow?.querySelector('.align-start > span:last-child');

    expect(energyIcon, 'Energy icon should be present').toBeTruthy();
    expect(energyText?.textContent?.trim(), 'Energy label should be displayed').toBe(
      'Électricité',
    );
  });

  it('should badge the energy icon of a pdl connected to a distributor', () => {
    const energyCells = fixture.nativeElement.querySelectorAll('tbody tr td:first-child');

    expect(
      energyCells[0]?.querySelector('actee-icon[name="remote"]'),
      'Connected pdl should carry the distributor badge',
    ).toBeTruthy();
    expect(
      energyCells[1]?.querySelector('actee-icon[name="remote"]'),
      'Pdl without connected distributor should carry no badge',
    ).toBeNull();
  });

  it('should display pdlIdentifier when provided for "Réseau de distribution" energy type', () => {
    const pdlReseauDistributionRow =
      fixture.nativeElement.querySelectorAll('tbody tr td');
    const numberCell = pdlReseauDistributionRow[COLUMN_INDEX.NUMBER];

    expect(numberCell?.textContent?.trim(), 'PRM number should be displayed').toBe(
      '01234567891548',
    );
    expect(
      numberCell?.classList.contains('missing'),
      'PRM number cell should not have "missing" class',
    ).toBe(false);
    expect(
      numberCell?.classList.contains('not-applicable'),
      'PRM number cell should not have "not-applicable" class',
    ).toBe(false);
  });

  it('should display empty string when pdlIdentifier is null for "Réseau de distribution" energy type', () => {
    const pdlWithNoDistributionRow = fixture.nativeElement.querySelectorAll(
      'tbody tr:nth-child(2) td',
    );
    const numberCell = pdlWithNoDistributionRow[COLUMN_INDEX.NUMBER];

    expect(
      numberCell?.textContent?.trim(),
      'Empty string should be displayed for missing pdlIdentifier',
    ).toBe('');
    expect(
      numberCell?.classList.contains('missing'),
      'PRM number cell should have "missing" class',
    ).toBe(true);
  });

  it('should display empty string when pdlIdentifier is null for "Hors-réseau" energy type', () => {
    const pdlHorsReseauWithoutCustomIdentifierRow =
      fixture.nativeElement.querySelectorAll('tbody tr:nth-child(4) td');
    const numberCell = pdlHorsReseauWithoutCustomIdentifierRow[COLUMN_INDEX.NUMBER];

    expect(
      numberCell?.textContent?.trim(),
      'Empty string should be displayed for "Hors-réseau" energy type',
    ).toBe('');
    expect(
      numberCell?.classList.contains('not-applicable'),
      'PRM number cell should have "not-applicable" class',
    ).toBe(true);
  });

  it('should display site name and percentage on one line for a mono-site PDL', () => {
    const firstRowCells = fixture.nativeElement.querySelectorAll('tbody tr td');
    const siteCell = firstRowCells[COLUMN_INDEX.SITE];
    const siteName = siteCell?.querySelector('.site-name');
    const percentage = siteCell?.querySelector('.percentage');

    expect(siteName?.textContent?.trim(), 'Site name should be displayed').toBe(
      'Hôtel de ville',
    );
    expect(percentage?.textContent?.trim(), 'Site percentage should be displayed').toBe(
      '90%',
    );
    expect(siteCell?.textContent).not.toContain('Bâtiment A');
    expect(siteCell?.querySelector('.multi-sites')).toBeNull();
    expect(siteCell?.querySelector('actee-icon[name="chevron-down"]')).toBeNull();
    expect(siteCell?.querySelector('actee-icon[name="chevron-up"]')).toBeNull();
  });

  it('should display site name and percentage when there is no building breakdown', () => {
    const pdlWithNoDistributionRow = fixture.nativeElement.querySelectorAll(
      'tbody tr:nth-child(2) td',
    );
    const siteCell = pdlWithNoDistributionRow[COLUMN_INDEX.SITE];
    const siteName = siteCell?.querySelector('.site-name');
    const percentage = siteCell?.querySelector('.percentage');

    expect(siteName?.textContent?.trim()).toBe('Mairie annexe');
    expect(percentage?.textContent?.trim()).toBe('100%');
    expect(siteCell?.textContent).not.toContain('Ensemble du site');
  });

  it('should display Multi-sites badge with total percentage for a multi-site PDL', () => {
    const multiSiteRow = fixture.nativeElement.querySelectorAll(
      'tbody tr:nth-child(5) td',
    );
    const siteCell = multiSiteRow[COLUMN_INDEX.SITE];
    const badge = siteCell?.querySelector('.multi-sites');
    const percentage = siteCell?.querySelector('.percentage');

    expect(badge?.textContent?.replace(/\s+/g, ' ').trim()).toContain('Multi-sites (2)');
    expect(percentage?.textContent?.trim()).toBe('100%');
    expect(siteCell?.textContent).not.toContain('Médiathèque Jean Berlioz');
    expect(siteCell?.querySelector('actee-icon[name="chevron-down"]')).toBeNull();
  });

  it('should display "Manquant" in red when the PDL is attached to no site', () => {
    const orphanRow = fixture.nativeElement.querySelectorAll('tbody tr:nth-child(6) td');
    const siteCell = orphanRow[COLUMN_INDEX.SITE];
    const orphanLabel = siteCell?.querySelector('.site-orphan');

    expect(orphanLabel?.textContent?.trim()).toBe('Manquant');
    expect(siteCell?.querySelector('.percentage')).toBeNull();
    expect(siteCell?.querySelector('.multi-sites')).toBeNull();
    expect(siteCell?.querySelector('.site-name')).toBeNull();
  });

  it('should display the type of attachment in a badge', () => {
    const badge = (row: number): string | undefined =>
      fixture.nativeElement
        .querySelector(`tbody tr:nth-child(${row}) [data-test="type-rattachement"]`)
        ?.textContent?.trim();

    expect(badge(1)).toBe('Sites & bâtiments');
    expect(badge(7)).toBe('Éclairage public');
  });

  it('should display the armoire name of a public lighting PDL, in red when missing', () => {
    const armoire = (row: number): HTMLElement =>
      fixture.nativeElement.querySelector(
        `tbody tr:nth-child(${row}) [data-test="armoire-name"]`,
      );

    expect(armoire(7).textContent?.trim()).toBe('Armoire du port');
    expect(armoire(7).classList).not.toContain('armoire-name--missing');
    expect(armoire(8).textContent?.trim()).toBe('Manquant');
    expect(armoire(8).classList).toContain('armoire-name--missing');
  });

  it('should display formatted date when lastDataUpdate exists', () => {
    const firstRowCells = fixture.nativeElement.querySelectorAll('tbody tr td');
    const dateCell = firstRowCells[COLUMN_INDEX.LAST_UPDATE];

    expect(dateCell?.textContent?.trim(), 'Formatted date should be displayed').toMatch(
      /\d{1,2}\/\d{1,2}\/\d{2,4}/,
    );
  });

  it('should display "Aucune donnée" when lastDataUpdate is null', () => {
    const pdlWithoutSiteRow = fixture.nativeElement.querySelectorAll(
      'tbody tr:nth-child(4) td',
    );
    const dateCell = pdlWithoutSiteRow[COLUMN_INDEX.LAST_UPDATE];

    expect(dateCell?.textContent?.trim(), '"Aucune donnée" should be displayed').toBe(
      'Aucune donnée',
    );
  });

  it('should display customIdentifier when provided for "Hors-réseau" energy type', () => {
    const pdlHorsReseauWithCustomIdentifierRow = fixture.nativeElement.querySelectorAll(
      'tbody tr:nth-child(3) td',
    );
    const customIdentifierCell =
      pdlHorsReseauWithCustomIdentifierRow[COLUMN_INDEX.CUSTOM_IDENTIFIER];

    expect(
      customIdentifierCell?.textContent?.trim(),
      'Custom identifier should be displayed',
    ).toBe('Cuve principale');
    expect(
      customIdentifierCell?.classList.contains('missing'),
      'Custom identifier cell should not have "missing" class',
    ).toBe(false);
  });

  it('should display empty string when customIdentifier is null for "Hors-réseau" energy type', () => {
    const pdlHorsReseauWithoutCustomIdentifierRow =
      fixture.nativeElement.querySelectorAll('tbody tr:nth-child(4) td');
    const customIdentifierCell =
      pdlHorsReseauWithoutCustomIdentifierRow[COLUMN_INDEX.CUSTOM_IDENTIFIER];

    expect(
      customIdentifierCell?.textContent?.trim(),
      'Empty string should be displayed for missing customIdentifier',
    ).toBe('');
    expect(
      customIdentifierCell?.classList.contains('missing'),
      'Custom identifier cell should have "missing" class',
    ).toBe(true);
  });

  it('should display empty string when customIdentifier is null for "Réseau de distribution" energy type', () => {
    const pdlReseauDistributionRow =
      fixture.nativeElement.querySelectorAll('tbody tr td');
    const customIdentifierCell = pdlReseauDistributionRow[COLUMN_INDEX.CUSTOM_IDENTIFIER];

    expect(
      customIdentifierCell?.textContent?.trim(),
      'Empty string should be displayed for "Réseau de distribution"',
    ).toBe('');
    expect(
      customIdentifierCell?.classList.contains('missing'),
      'Custom identifier cell should not have "missing" class',
    ).toBe(false);
  });

  it('should not display building-level details in the site column', () => {
    const firstRowCells = fixture.nativeElement.querySelectorAll('tbody tr td');
    const siteCell = firstRowCells[COLUMN_INDEX.SITE];

    expect(siteCell?.querySelectorAll('img.distribution-icon').length).toBe(0);
    expect(siteCell?.querySelector('[role="listitem"]')).toBeNull();
  });

  it('should call setSimpleSorting on facade when sorting changes', () => {
    const dataTable = fixture.nativeElement.querySelector('actee-data-table');
    const sortEvent = { active: 'Dernière donnée', direction: 'asc' as const };
    dataTable?.dispatchEvent(new CustomEvent('sortValueChange', { detail: sortEvent }));

    expect(mockPdlListFacade.setSimpleSorting).toHaveBeenCalled();
  });
});

describe('PdlTableComponent - Empty state', () => {
  let component: TestHostComponent;
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(async () => {
    installVirtualScrollViewport();
    mockRouter.navigate.mockClear();
    mockPdlListFacade.onAddPdl.mockClear();
    mockPdlListFacade.setSimpleSorting.mockClear();

    (
      mockPdlListFacade as {
        filteredPdlList: ReturnType<typeof signal>;
      }
    ).filteredPdlList = signal([]);
    (
      mockPdlListFacade as {
        pdlLength: ReturnType<typeof signal>;
      }
    ).pdlLength = signal(0);
    (
      mockPdlListFacade as {
        typeEnergiesValue: ReturnType<typeof signal>;
      }
    ).typeEnergiesValue = signal(undefined);
    (
      mockPdlListFacade as {
        pdlListResourceIsLoading: ReturnType<typeof signal>;
      }
    ).pdlListResourceIsLoading = signal(false);
    (
      mockPdlListFacade as {
        sortValue: ReturnType<typeof signal>;
      }
    ).sortValue = signal({
      active: null,
      direction: 'asc',
    });
    (
      mockPdlListFacade as {
        sortTogglesActive: ReturnType<typeof signal>;
      }
    ).sortTogglesActive = signal(true);
    mockPdlListFacade.canWrite.set(true);
    mockPdlListFacade.onAddPdl.mockClear();

    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: Router, useValue: mockRouter },
        { provide: OpStore, useValue: mockOpStore },
        { provide: PdlListFacade, useValue: mockPdlListFacade },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display empty state when no data', () => {
    const emptyState = getEmptyState(fixture);

    expect(emptyState, 'Empty state should be visible').toBeTruthy();
  });

  it('should not display data table when no data', () => {
    const dataTable = getDataTable(fixture);

    expect(
      dataTable,
      'Data table should not be visible when there is no data',
    ).toBeNull();
  });

  it('should display the energy illustration', () => {
    const image = getEmptyState(fixture)?.querySelector('img');

    expect(image?.getAttribute('src')).toContain(
      'images/empty-state-energy-animated.svg',
    );
  });

  it('should display empty state heading', () => {
    const heading = fixture.nativeElement.querySelector('[ipperEmptyStateTitle]');

    expect(heading?.textContent?.trim(), 'Empty state heading should be displayed').toBe(
      "Vous n'avez aucun point de livraison dans votre inventaire.",
    );
  });

  it('should display empty state description', () => {
    const description = fixture.nativeElement.querySelector(
      '[ipperEmptyStateDescription]',
    );

    expect(
      description?.textContent?.trim(),
      'Empty state description should be displayed',
    ).toContain('Cliquez sur "Ajouter un PDL"');
  });

  it('should display add PDL button', () => {
    const addButton = getAddButton(fixture);

    expect(addButton, 'Add PDL button should be present').toBeTruthy();
    expect(addButton?.textContent?.trim()).toContain('Ajouter un PDL');
  });

  it('should navigate to creation-pdl when add button is clicked', () => {
    getAddButton(fixture)?.click();

    expect(mockPdlListFacade.onAddPdl).toHaveBeenCalledOnce();
  });

  it('should hide the description and the add button without write permission', async () => {
    mockPdlListFacade.canWrite.set(false);
    await fixture.whenStable();

    expect(
      fixture.nativeElement.querySelector('[ipperEmptyStateTitle]'),
      'Heading should stay visible',
    ).toBeTruthy();
    expect(
      fixture.nativeElement.querySelector('[ipperEmptyStateDescription]'),
    ).toBeNull();
    expect(getAddButton(fixture)).toBeNull();
  });

  it('should still display curtain even when no data', () => {
    const curtain = getCurtain(fixture);

    expect(curtain, 'Curtain should be present even without data').toBeTruthy();
  });
});

// Column indexes
const COLUMN_INDEX = {
  ENERGY_TYPE: 0,
  NUMBER: 1,
  CUSTOM_IDENTIFIER: 2,
  SITE: 4,
  LAST_UPDATE: 5,
  MANDATE: 6,
} as const;

// Helper functions
function getDataTable(fixture: ComponentFixture<unknown>): HTMLElement | null {
  return fixture.nativeElement.querySelector('actee-data-table');
}

function getEmptyState(fixture: ComponentFixture<unknown>): HTMLElement | null {
  return fixture.nativeElement.querySelector('ipper-empty-state');
}

function getAddButton(fixture: ComponentFixture<unknown>): HTMLButtonElement | null {
  return fixture.nativeElement.querySelector('button[ipperEmptyStateCta]');
}

function getCurtain(fixture: ComponentFixture<unknown>): HTMLElement | null {
  return fixture.nativeElement.querySelector(
    '[role="progressbar"][aria-label="Chargement des données"]',
  );
}

function getLoader(fixture: ComponentFixture<unknown>): HTMLElement | null {
  return fixture.nativeElement.querySelector('img[alt="Chargement en cours"]');
}
