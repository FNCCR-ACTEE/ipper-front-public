import { ApplicationRef, provideZonelessChangeDetection, resource } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import type { Mock } from 'vitest';
import { AdminDemandesAccesApiService } from '@domains/admin/demandes-acces/demandes-acces.api';
import { privateDemandesAccesFixture } from '@domains/admin/demandes-acces/demandes-acces.fixture';
import { DemandeAcces } from '@domains/admin/demandes-acces/demandes-acces.models';
import { ModalService } from '@shared/components/modal/modal.service';
import { FilterSortModalComponent } from '@shared/components/table-toolbar/modals/filter-sort-modal/filter-sort-modal.component';
import { FilterSortModalResult, SortDirection } from '@shared/types/filter-sort.types';
import { DEMANDE_AJOUT_COLUMNS } from './demandes-ajouts.model';
import { DemandesAjoutsPrivesFacade } from './demandes-ajouts-prives.facade';
import { DemandesAjoutsPrivesStore } from './demandes-ajouts-prives.store';

describe('DemandesAjoutsPrivesFacade', () => {
  let facade: DemandesAjoutsPrivesFacade;
  let modalOpen: Mock;

  beforeEach(async () => {
    modalOpen = vi.fn().mockName('ModalService.open').mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        DemandesAjoutsPrivesStore,
        DemandesAjoutsPrivesFacade,
        { provide: ModalService, useValue: { open: modalOpen } },
        {
          provide: AdminDemandesAccesApiService,
          useValue: {
            createListResource: () =>
              resource<DemandeAcces[], unknown>({
                loader: async () => privateDemandesAccesFixture.items,
                defaultValue: [],
              }),
          },
        },
      ],
    });
    facade = TestBed.inject(DemandesAjoutsPrivesFacade);
    await TestBed.inject(ApplicationRef).whenStable();
  });

  it('should open the filter/sort modal on the sort tab', async () => {
    await facade.openSortModal();

    expect(modalOpen).toHaveBeenCalledWith(
      expect.objectContaining({
        component: FilterSortModalComponent,
        size: 'large',
        data: expect.objectContaining({ initialTab: 'sort', currentSorts: [] }),
      }),
    );
  });

  it('should apply the sorts returned by the modal', async () => {
    const result: FilterSortModalResult = {
      filters: [],
      sorts: [
        {
          id: 'sort-1',
          category: DEMANDE_AJOUT_COLUMNS.name,
          direction: SortDirection.DESC,
          order: 0,
        },
      ],
    };
    modalOpen.mockResolvedValueOnce(result);

    await facade.openSortModal();

    expect(facade.sortCount()).toBe(1);
    expect(facade.dataTable()[0].data.nom).toBe('Lambert');
    expect(facade.sortTogglesActive()).toBe(false);
  });

  it('should reset the sorting when the column toggle is cleared', () => {
    facade.setSimpleSorting({ active: DEMANDE_AJOUT_COLUMNS.date, direction: 'desc' });
    expect(facade.sortCount()).toBe(1);

    facade.setSimpleSorting({ active: null, direction: 'asc' });

    expect(facade.sortCount()).toBe(0);
  });

  it('should filter results by search query', () => {
    facade.setSearchQuery('bretagne');

    expect(facade.resultsCount()).toBe(1);
  });

  it('should open the fiche of a user relatively to the current tab', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    facade.openDetail('user-10');

    expect(navigate).toHaveBeenCalledWith(['user-10'], {
      relativeTo: TestBed.inject(ActivatedRoute),
    });
  });
});
