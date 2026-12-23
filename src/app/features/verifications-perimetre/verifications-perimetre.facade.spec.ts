import type { Mock } from 'vitest';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationService } from '@core/navigation/navigation.service';
import { AdminVerificationsPerimetreStore } from '@domains/admin/declarations-op-enfants/verifications-perimetre.store';
import { VerificationsPerimetreFacade } from './verifications-perimetre.facade';
import { VerificationsPerimetreStore } from './verifications-perimetre.store';

describe('VerificationsPerimetreFacade', () => {
  let facade: VerificationsPerimetreFacade;
  let navigateAdmin: Mock;
  let verificationsStoreMock: {
    setStatusFilter: Mock;
    setOrderDirection: Mock;
    setPage: Mock;
  };

  beforeEach(() => {
    navigateAdmin = vi.fn().mockName('NavigationService.navigateAdmin');
    verificationsStoreMock = {
      setStatusFilter: vi.fn().mockName('setStatusFilter'),
      setOrderDirection: vi.fn().mockName('setOrderDirection'),
      setPage: vi.fn().mockName('setPage'),
    };

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        VerificationsPerimetreFacade,
        {
          provide: VerificationsPerimetreStore,
          useValue: {
            dataTable: signal([]),
            isLoading: signal(false),
            emptyTableMessage: signal(''),
            total: signal(0),
            statusFilter: signal('a_verifier'),
            statutFilterOptions: signal([]),
            orderDirection: signal('desc'),
            pageIndex: signal(0),
            pageSize: signal(10),
          },
        },
        { provide: AdminVerificationsPerimetreStore, useValue: verificationsStoreMock },
        { provide: NavigationService, useValue: { navigateAdmin } },
      ],
    });
    facade = TestBed.inject(VerificationsPerimetreFacade);
  });

  it('should delegate the filters and the page to the domain store', () => {
    facade.setStatusFilter(null);
    facade.setOrderDirection('asc');
    facade.setPage(2);

    expect(verificationsStoreMock.setStatusFilter).toHaveBeenCalledWith(null);
    expect(verificationsStoreMock.setOrderDirection).toHaveBeenCalledWith('asc');
    expect(verificationsStoreMock.setPage).toHaveBeenCalledWith(3);
  });

  it('should open the detail drawer of a request', () => {
    facade.openDetail('verif-1');

    expect(navigateAdmin).toHaveBeenCalledWith([
      'declarations-perimetre',
      'verifications',
      'verif-1',
    ]);
  });
});
