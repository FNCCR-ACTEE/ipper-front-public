import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { BehaviorSubject, map } from 'rxjs';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import { FilterSelectOption } from '@shared/components/filter-select/filter-select.model';
import { SitesFilterBarComponent } from '@features/sites-filters/ui/sites-filter-bar/sites-filter-bar.component';
import { SiteHeaderComponent } from './site-header.component';

@Component({ selector: 'ipper-sites-filter-bar', template: '' })
class SitesFilterBarStubComponent {}

describe('SiteHeaderComponent', () => {
  let fixture: ComponentFixture<SiteHeaderComponent>;

  const facadeMock = () => {
    const searchQuery = signal('');
    return {
      searchQuery,
      displayedSitesCount: signal(42),
      inventoryLength: signal(42),
      canRead: signal(true),
      canWrite: signal(true),
      canEdit: signal(true),
      editDisabledReason: signal<string | null>(null),
      isEditMode: signal(false),
      isMapActive: signal(0),
      filterList: signal<FilterSelectOption[]>([
        { value: 'all', label: 'Tous mes sites', count: 42 },
        { value: 'not-located', label: 'Sites non localisés', count: 2 },
      ]),
      selectedFilterId: signal('all'),
      canCreateView: signal(false),
      isFiltersBarOpen: signal(false),
      hasActiveFilters: signal(false),
      toggleFiltersBar: vi.fn(),
      setSearchQuery: vi.fn((query: string) => searchQuery.set(query)),
      selectFilter: vi.fn(async () => true),
      enterEditMode: vi.fn(),
      exitEditMode: vi.fn(async () => undefined),
      downloadExport: vi.fn(),
      createSite: vi.fn(),
      createView: vi.fn(),
      manageViews: vi.fn(),
      goToTable: vi.fn(async () => true),
      goToMap: vi.fn(async () => true),
    };
  };
  let facade: ReturnType<typeof facadeMock>;
  // Largeur d'écran sous 1280px (mode compact du header)
  let isCompact$: BehaviorSubject<boolean>;

  beforeEach(async () => {
    facade = facadeMock();
    isCompact$ = new BehaviorSubject(false);
    TestBed.configureTestingModule({
      imports: [SiteHeaderComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: SiteHeaderFacade, useValue: facade },
        {
          provide: BreakpointObserver,
          useValue: {
            observe: () =>
              isCompact$.pipe(
                map((matches): BreakpointState => ({ matches, breakpoints: {} })),
              ),
          },
        },
      ],
    });
    TestBed.overrideComponent(SiteHeaderComponent, {
      remove: { imports: [SitesFilterBarComponent] },
      add: { imports: [SitesFilterBarStubComponent] },
    });
    fixture = TestBed.createComponent(SiteHeaderComponent);
    await fixture.whenStable();
  });

  const button = (name: string | RegExp) => screen.queryByRole('button', { name });
  const searchField = () => screen.queryByRole<HTMLInputElement>('searchbox');
  const stable = () => fixture.whenStable();
  const type = async (value: string) => {
    const field = searchField()!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    await stable();
  };

  it('should show the number of displayed sites in the title', () => {
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('(42)');
  });

  describe('search', () => {
    it('should only show the magnifier button at first', () => {
      expect(button('Rechercher un site')).not.toBeNull();
      expect(searchField()).toBeNull();
    });

    it('should expand into a focused search field on click', async () => {
      button('Rechercher un site')!.click();
      await stable();

      expect(searchField()).not.toBeNull();
      expect(document.activeElement).toBe(searchField());
    });

    it('should flag the header while the search is expanded', async () => {
      const header = () => fixture.nativeElement.querySelector('header') as HTMLElement;
      expect(header().classList).not.toContain('site-header--search-open');

      button('Rechercher un site')!.click();
      await stable();

      expect(header().classList).toContain('site-header--search-open');
    });

    it('should search the table while typing', async () => {
      button('Rechercher un site')!.click();
      await stable();

      await type('mairie');

      expect(facade.setSearchQuery).toHaveBeenCalledWith('mairie');
    });

    it('should collapse on blur when the field is empty', async () => {
      button('Rechercher un site')!.click();
      await stable();

      searchField()!.dispatchEvent(new Event('blur'));
      await stable();

      expect(searchField()).toBeNull();
      expect(button('Rechercher un site')).not.toBeNull();
    });

    it('should stay expanded on blur while a search is typed', async () => {
      button('Rechercher un site')!.click();
      await stable();
      await type('mairie');

      searchField()!.dispatchEvent(new Event('blur'));
      await stable();

      expect(searchField()).not.toBeNull();
    });

    it('should stay expanded while a search is applied', async () => {
      facade.searchQuery.set('école');
      await stable();

      expect(searchField()?.value).toBe('école');
    });

    it('should clear the search and keep the field open', async () => {
      facade.searchQuery.set('école');
      await stable();

      button('Effacer la recherche')!.click();
      await stable();

      expect(facade.setSearchQuery).toHaveBeenCalledWith('');
      expect(searchField()).not.toBeNull();
    });

    it('should clear the search and collapse on Escape', async () => {
      facade.searchQuery.set('école');
      await stable();

      searchField()!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      );
      await stable();

      expect(facade.setSearchQuery).toHaveBeenCalledWith('');
      expect(searchField()).toBeNull();
    });

    it('should disable the search without read permission', async () => {
      facade.canRead.set(false);
      await stable();

      expect(button('Rechercher un site')).toBeDisabled();
    });
  });

  describe('filters', () => {
    const filterButton = () => button(/Filtrer/)!;
    const filterBar = () => fixture.nativeElement.querySelector('ipper-sites-filter-bar');

    it('should toggle the filters bar', () => {
      filterButton().click();

      expect(facade.toggleFiltersBar).toHaveBeenCalledOnce();
    });

    it('should show the filters bar under the header while it is open', async () => {
      expect(filterBar()).toBeNull();
      expect(filterButton()).toHaveAttribute('aria-expanded', 'false');

      facade.isFiltersBarOpen.set(true);
      await stable();

      expect(filterBar()).not.toBeNull();
      expect(filterButton()).toHaveAttribute('aria-expanded', 'true');
    });

    it('should switch « Filtrer » to its active state while the filters bar is open', async () => {
      expect(filterButton().classList).not.toContain('actee-button--active');

      facade.isFiltersBarOpen.set(true);
      await stable();

      expect(filterButton().classList).toContain('actee-button--active');
    });

    it('should switch « Filtrer » to its active state while filters are applied', async () => {
      expect(filterButton().classList).not.toContain('has-active-filters');

      facade.hasActiveFilters.set(true);
      await stable();

      expect(filterButton().classList).toContain('has-active-filters');
      expect(filterButton().classList).toContain('actee-button--active');
    });
  });

  describe('in lecture', () => {
    it('should offer to edit, add and export', () => {
      button(/Modifier/)!.click();
      button(/Ajouter/)!.click();
      button('Exporter le tableau des sites')!.click();

      expect(facade.enterEditMode).toHaveBeenCalledOnce();
      expect(facade.createSite).toHaveBeenCalledOnce();
      expect(facade.downloadExport).toHaveBeenCalledOnce();
      expect(button(/Terminer/)).toBeNull();
    });

    it('should disable the actions the user is not allowed to do', async () => {
      facade.canEdit.set(false);
      facade.canWrite.set(false);
      facade.canRead.set(false);
      await stable();

      expect(button(/Modifier/)).toBeDisabled();
      expect(button(/Ajouter/)).toBeDisabled();
      expect(button('Exporter le tableau des sites')).toBeDisabled();
    });
  });

  describe('in edition', () => {
    beforeEach(async () => {
      facade.isEditMode.set(true);
      await stable();
    });

    it('should replace the actions with « Terminer »', () => {
      expect(button(/Modifier/)).toBeNull();
      expect(button(/Ajouter/)).toBeNull();
      expect(button('Exporter le tableau des sites')).toBeNull();
      expect(button(/Terminer/)).not.toBeNull();
    });

    it('should leave edition on « Terminer »', () => {
      button(/Terminer/)!.click();

      expect(facade.exitEditMode).toHaveBeenCalledOnce();
    });
  });

  it('should send the chosen filter to the facade', async () => {
    fixture.nativeElement.querySelector('.ipper-filter-select__trigger').click();
    await stable();

    screen.getByRole('option', { name: /Sites non localisés/ }).click();
    await stable();

    expect(facade.selectFilter).toHaveBeenCalledWith('not-located');
  });

  describe('with an empty inventory', () => {
    beforeEach(async () => {
      facade.inventoryLength.set(0);
      await stable();
    });

    it('should keep the title and the table/map tabs', () => {
      expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('(42)');
      expect(button('Vue tableau')).not.toBeNull();
      expect(button('Vue carte')).not.toBeNull();
    });

    it('should hide the filter select', () => {
      expect(fixture.nativeElement.querySelector('ipper-filter-select')).toBeNull();
    });

    it('should hide the search, filter, edit, add and export actions', () => {
      expect(button('Rechercher un site')).toBeNull();
      expect(button(/Filtrer/)).toBeNull();
      expect(button(/Modifier/)).toBeNull();
      expect(button(/Ajouter/)).toBeNull();
      expect(button('Exporter le tableau des sites')).toBeNull();
    });

    it('should show the actions again once a site is added', async () => {
      facade.inventoryLength.set(1);
      await stable();

      expect(fixture.nativeElement.querySelector('ipper-filter-select')).not.toBeNull();
      expect(button(/Ajouter/)).not.toBeNull();
    });
  });

  describe('below 1280px', () => {
    beforeEach(async () => {
      isCompact$.next(true);
      await stable();
    });

    it('should keep only the icons of « Filtrer », « Modifier » and « Ajouter »', () => {
      for (const label of ['Filtrer', 'Modifier', 'Ajouter']) {
        const actionButton = button(label);
        expect(actionButton).not.toBeNull();
        expect(actionButton?.textContent?.trim()).toBe('');
      }
    });

    it('should show the tabs as icons', () => {
      expect(button('Vue tableau')?.textContent?.trim()).toBe('');
      expect(button('Vue carte')?.textContent?.trim()).toBe('');
    });

    it('should keep the actions working', () => {
      button('Modifier')!.click();
      button('Ajouter')!.click();

      expect(facade.enterEditMode).toHaveBeenCalledOnce();
      expect(facade.createSite).toHaveBeenCalledOnce();
    });
  });
});
