import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { testProviders } from '@testing/ds-test-helpers';
import { SiteTableFacade } from '@features/site-table/site-table.facade';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';

import { SitesTableComponent } from './sites-table.component';

describe('SitesTableComponent', () => {
  let fixture: ComponentFixture<SitesTableComponent>;

  const canWrite = signal(false);
  const facadeMock = {
    inventoryLength: signal(0),
    tableRows: signal([]),
    filteredSitesLength: signal(0),
    selectedSite: signal(null),
    isInitialLoading: signal(false),
    sortValue: signal(null),
    sortTogglesActive: signal(false),
    canRead: signal(true),
    canWrite,
    goToCreateSite: vi.fn(),
  };

  const query = <T extends Element = HTMLElement>(selector: string): T | null =>
    fixture.nativeElement.querySelector(selector);

  beforeEach(async () => {
    canWrite.set(false);
    facadeMock.goToCreateSite.mockClear();

    await TestBed.configureTestingModule({
      imports: [SitesTableComponent],
      providers: [
        ...testProviders,
        { provide: SiteTableFacade, useValue: facadeMock },
        {
          provide: SiteTableEditFacade,
          useValue: { isEditMode: signal(false), showEditTable: signal(false) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SitesTableComponent);
    await fixture.whenStable();
  });

  describe('empty inventory', () => {
    it('should display the empty state with the sites illustration and theme', () => {
      const emptyState = query('ipper-empty-state');

      expect(emptyState).not.toBeNull();
      expect(emptyState?.classList).toContain('empty-state--account');
      expect(emptyState?.querySelector('img')?.getAttribute('src')).toContain(
        'images/empty-state-sites-animated.svg',
      );
    });

    it('should display the title', () => {
      expect(query('h2')?.textContent).toBe(
        "Vous n'avez aucun site dans votre inventaire.",
      );
    });

    it('should hide the description and the add button without write permission', () => {
      expect(query('[ipperEmptyStateDescription]')).toBeNull();
      expect(query('[ipperEmptyStateCta]')).toBeNull();
    });

    describe('with write permission', () => {
      beforeEach(async () => {
        canWrite.set(true);
        await fixture.whenStable();
      });

      it('should display the description and the add button', () => {
        expect(query('[ipperEmptyStateDescription]')?.textContent).toContain(
          'Ajouter des sites',
        );
        expect(query('[ipperEmptyStateCta]')?.textContent).toContain('Ajouter des sites');
      });

      it('should open the site creation when clicking the add button', () => {
        query<HTMLButtonElement>('button[ipperEmptyStateCta]')?.click();

        expect(facadeMock.goToCreateSite).toHaveBeenCalledOnce();
      });
    });
  });
});
