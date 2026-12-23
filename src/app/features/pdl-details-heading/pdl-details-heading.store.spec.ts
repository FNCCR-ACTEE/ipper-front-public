import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { DISTRIBUTOR, Distributor } from '@domains/consentements/consentements.models';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { OpStore } from '@domains/op/op.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { PdlDetailsHeadingStore } from './pdl-details-heading.store';

describe('PdlDetailsHeadingStore', () => {
  const setup = (distributeur: Distributor | null | undefined) => {
    const pdls: Record<string, PointDeLivraison> =
      distributeur === undefined
        ? {}
        : {
            'pdl-1': {
              id: 'pdl-1',
              estCommunicant: true,
              distributeur,
            } as PointDeLivraison,
          };

    TestBed.configureTestingModule({
      providers: [
        PdlDetailsHeadingStore,
        {
          provide: PdlsStore,
          useValue: {
            selectedPdlId: signal(distributeur === undefined ? null : 'pdl-1'),
            pdlListEntityMap: signal(pdls),
            typeEnergieEntities: signal([]),
          },
        },
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
        { provide: AuthenticationStore, useValue: { hasPermissions: () => true } },
      ],
    });

    return TestBed.inject(PdlDetailsHeadingStore);
  };

  describe('isConnectedDistributor', () => {
    it('should be false without selected PDL', () => {
      expect(setup(undefined).isConnectedDistributor()).toBe(false);
    });

    it('should be false for a communicating PDL without connected distributor', () => {
      expect(setup(null).isConnectedDistributor()).toBe(false);
    });

    it('should be true when a distributor is connected to the selected PDL', () => {
      expect(setup(DISTRIBUTOR.ENEDIS).isConnectedDistributor()).toBe(true);
    });
  });

  describe('isOrphan', () => {
    const setupDistribution = (items: { siteName: string }[] | null) => {
      TestBed.resetTestingModule();
      const pdls: Record<string, PointDeLivraison> =
        items === null
          ? {}
          : {
              'pdl-1': {
                id: 'pdl-1',
                distribution: { items },
              } as PointDeLivraison,
            };

      TestBed.configureTestingModule({
        providers: [
          PdlDetailsHeadingStore,
          {
            provide: PdlsStore,
            useValue: {
              selectedPdlId: signal(items === null ? null : 'pdl-1'),
              pdlListEntityMap: signal(pdls),
              typeEnergieEntities: signal([]),
            },
          },
          { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
          { provide: AuthenticationStore, useValue: { hasPermissions: () => true } },
        ],
      });

      return TestBed.inject(PdlDetailsHeadingStore);
    };

    it('should be false without a selected PDL', () => {
      expect(setupDistribution(null).isOrphan()).toBe(false);
    });

    it('should be false when the PDL is attached to a site', () => {
      expect(setupDistribution([{ siteName: 'Mairie' }]).isOrphan()).toBe(false);
    });

    it('should be true when the PDL has no attached site', () => {
      expect(setupDistribution([]).isOrphan()).toBe(true);
    });
  });

  describe('selectedPdlName and selectedPdlCaption', () => {
    const setupIdentifiers = (customIdentifier: string | null, pdlIdentifier: string) => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          PdlDetailsHeadingStore,
          {
            provide: PdlsStore,
            useValue: {
              selectedPdlId: signal('pdl-1'),
              pdlListEntityMap: signal({
                'pdl-1': {
                  id: 'pdl-1',
                  typeEnergie: 'FIOUL',
                  customIdentifier,
                  pdlIdentifier,
                  distribution: { items: [] },
                } as unknown as PointDeLivraison,
              }),
              typeEnergieEntities: signal([
                { code: 'FIOUL', label: 'Fioul' } as TypeEnergie,
              ]),
            },
          },
          { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
          { provide: AuthenticationStore, useValue: { hasPermissions: () => true } },
        ],
      });

      return TestBed.inject(PdlDetailsHeadingStore);
    };

    it('should put the PDL identifier forward and the energy with the internal identifier in the caption', () => {
      const store = setupIdentifiers('Chaudière Mairie', '564739201245');

      expect(store.selectedPdlName()).toBe('564739201245');
      expect(store.selectedPdlCaption()).toBe('Fioul • Chaudière Mairie');
    });

    it('should only show the energy in the caption without internal identifier', () => {
      const store = setupIdentifiers(null, '564739201245');

      expect(store.selectedPdlName()).toBe('564739201245');
      expect(store.selectedPdlCaption()).toBe('Fioul');
    });

    it('should only show the energy in the caption when the internal identifier is blank', () => {
      const store = setupIdentifiers('   ', '564739201245');

      expect(store.selectedPdlName()).toBe('564739201245');
      expect(store.selectedPdlCaption()).toBe('Fioul');
    });
  });
});
