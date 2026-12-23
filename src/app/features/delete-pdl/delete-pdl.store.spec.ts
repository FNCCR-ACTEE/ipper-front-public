import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PdlConsommationStore } from '@domains/consommations-pdl/consommations-pdl.store';
import { PdlLivraisonsStore } from '@domains/livraisons-pdl/livraisons-pdl.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { PointDeLivraison, SiteDistribution } from '@domains/pdls/models/pdls.model';
import { ItemsPaginatedResponse } from '@shared/types/api-response.types';
import { DeletePdlStore } from './delete-pdl.store';

type PaginatedTotal = Pick<ItemsPaginatedResponse<unknown>, 'total'>;

describe('DeletePdlStore', () => {
  let pdlStoreMock: {
    selectedPdl: ReturnType<typeof signal<PointDeLivraison | undefined>>;
    selectedPdlId: ReturnType<typeof signal<string | null>>;
    isLivraisonHistory: ReturnType<typeof signal<boolean>>;
    deleteIsPending: ReturnType<typeof signal<boolean>>;
  };
  let consommationStoreMock: {
    consommationsValue: ReturnType<typeof signal<PaginatedTotal | undefined>>;
  };
  let livraisonStoreMock: {
    livraisonsValue: ReturnType<typeof signal<PaginatedTotal | undefined>>;
  };

  const buildPdl = (items: Partial<SiteDistribution>[]): PointDeLivraison =>
    ({
      pdlIdentifier: 'PDL-123',
      distribution: { items },
    }) as PointDeLivraison;

  const setup = (
    options: {
      selectedPdl?: PointDeLivraison;
      selectedPdlId?: string | null;
      isLivraisonHistory?: boolean;
      consommationsTotal?: number;
      livraisonsTotal?: number;
    } = {},
  ) => {
    pdlStoreMock = {
      selectedPdl: signal(options.selectedPdl),
      selectedPdlId: signal(options.selectedPdlId ?? null),
      isLivraisonHistory: signal(options.isLivraisonHistory ?? false),
      deleteIsPending: signal(false),
    };
    consommationStoreMock = {
      consommationsValue: signal(
        options.consommationsTotal !== undefined
          ? { total: options.consommationsTotal }
          : undefined,
      ),
    };
    livraisonStoreMock = {
      livraisonsValue: signal(
        options.livraisonsTotal !== undefined
          ? { total: options.livraisonsTotal }
          : undefined,
      ),
    };

    TestBed.configureTestingModule({
      providers: [
        DeletePdlStore,
        { provide: PdlsStore, useValue: pdlStoreMock },
        { provide: PdlConsommationStore, useValue: consommationStoreMock },
        { provide: PdlLivraisonsStore, useValue: livraisonStoreMock },
      ],
    });

    return TestBed.inject(DeletePdlStore);
  };

  describe('pdlName', () => {
    it('should return undefined when no PDL is selected', () => {
      expect(setup().pdlName()).toBeUndefined();
    });

    it('should return the selected PDL identifier', () => {
      const store = setup({ selectedPdl: buildPdl([]) });
      expect(store.pdlName()).toBe('PDL-123');
    });
  });

  describe('sites', () => {
    it('should return an empty array when no PDL is selected', () => {
      expect(setup().sites()).toEqual([]);
    });

    it('should return the distribution sites of the selected PDL', () => {
      const items = [{ siteId: 's1', siteName: 'Mairie' }];
      const store = setup({ selectedPdl: buildPdl(items) });
      expect(store.sites()).toEqual(items as SiteDistribution[]);
    });
  });

  describe('isMultiSite', () => {
    it('should be false without site', () => {
      expect(setup({ selectedPdl: buildPdl([]) }).isMultiSite()).toBe(false);
    });

    it('should be false with a single site', () => {
      expect(setup({ selectedPdl: buildPdl([{ siteId: 's1' }]) }).isMultiSite()).toBe(
        false,
      );
    });

    it('should be true with more than one site', () => {
      const store = setup({
        selectedPdl: buildPdl([{ siteId: 's1' }, { siteId: 's2' }]),
      });
      expect(store.isMultiSite()).toBe(true);
    });
  });

  describe('dataCount', () => {
    it('should return 0 when no data resource is loaded', () => {
      expect(setup().dataCount()).toBe(0);
    });

    it('should return the consommations total for a consumption PDL', () => {
      const store = setup({ isLivraisonHistory: false, consommationsTotal: 36 });
      expect(store.dataCount()).toBe(36);
    });

    it('should return the livraisons total for a livraison PDL', () => {
      const store = setup({ isLivraisonHistory: true, livraisonsTotal: 12 });
      expect(store.dataCount()).toBe(12);
    });
  });

  describe('isDeletePending', () => {
    it('should re-expose the delete mutation pending state', () => {
      const store = setup();
      expect(store.isDeletePending()).toBe(false);
      pdlStoreMock.deleteIsPending.set(true);
      expect(store.isDeletePending()).toBe(true);
    });
  });
});
