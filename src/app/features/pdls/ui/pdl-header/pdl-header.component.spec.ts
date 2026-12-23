import { signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import type { PdlFiltersState } from '@features/pdls/pdl-filters.models';
import { TYPE_RATTACHEMENT_OPTIONS } from '@features/pdls/pdl-filters.models';
import { PdlListFacade } from '@features/pdls/pdl-list.facade';
import { PdlHeaderComponent } from './pdl-header.component';

describe('PdlHeaderComponent', () => {
  let fixture: ComponentFixture<PdlHeaderComponent>;
  let facade: ReturnType<typeof facadeMock>;

  const facadeMock = () => {
    const searchQuery = signal('');
    const isFiltersBarOpen = signal(false);
    return {
      searchQuery,
      isFiltersBarOpen,
      inventoryLength: signal(17),
      pdlListLength: signal(12),
      canWrite: signal(true),
      canCreateView: signal(false),
      hasActiveFilters: signal(false),
      exportLoading: signal(false),
      selectedViewId: signal('all'),
      viewOptions: signal([{ value: 'all', label: 'Tous mes points de livraison' }]),
      activeFilters: signal<PdlFiltersState>({ typeEnergie: [], typeRattachement: [] }),
      energyOptions: signal([]),
      typeRattachementOptions: signal(TYPE_RATTACHEMENT_OPTIONS),
      setSearchQuery: vi.fn((query: string) => searchQuery.set(query)),
      toggleFiltersBar: vi.fn(() => isFiltersBarOpen.update((isOpen) => !isOpen)),
      closeFiltersBar: vi.fn(() => isFiltersBarOpen.set(false)),
      patchFilters: vi.fn(),
      clearFilters: vi.fn(),
      onAddPdl: vi.fn(),
      downloadExport: vi.fn(async () => undefined),
    };
  };

  beforeEach(async () => {
    facade = facadeMock();
    TestBed.configureTestingModule({
      imports: [PdlHeaderComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: PdlListFacade, useValue: facade },
      ],
    });
    fixture = TestBed.createComponent(PdlHeaderComponent);
    await fixture.whenStable();
  });

  const button = (name: string | RegExp) => screen.queryByRole('button', { name });
  const click = async (name: string | RegExp) => {
    button(name)!.click();
    await fixture.whenStable();
  };

  it('should show the number of displayed PDLs', () => {
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('(12)');
  });

  it('should open a focused search field and search while typing', async () => {
    await click('Rechercher un point de livraison');
    const field = screen.getByRole<HTMLInputElement>('searchbox');
    expect(document.activeElement).toBe(field);

    field.value = 'port';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(facade.setSearchQuery).toHaveBeenCalledWith('port');
  });

  it('should filter on the type of attachment', async () => {
    await click(/Filtrer/);
    await click(/Type de rattachement/);
    screen.getByRole('option', { name: /Éclairage public/ }).click();
    await fixture.whenStable();

    expect(facade.patchFilters).toHaveBeenCalledWith({
      typeRattachement: ['armoire_eclairage'],
    });
  });

  it('should export without write permission, but not add a PDL', async () => {
    facade.canWrite.set(false);
    await fixture.whenStable();

    expect(button(/Ajouter un PDL/)).toHaveProperty('disabled', true);
    await click('Exporter le tableau des points de livraison');
    expect(facade.downloadExport).toHaveBeenCalledOnce();
  });

  it('should block the export button while exporting', async () => {
    facade.exportLoading.set(true);
    await fixture.whenStable();

    const exportButton = button('Exporter le tableau des points de livraison');
    expect(exportButton).toHaveProperty('disabled', true);
    expect(exportButton?.getAttribute('aria-busy')).toBe('true');
  });

  it('should only show the title without any PDL', async () => {
    facade.inventoryLength.set(0);
    await fixture.whenStable();

    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});
