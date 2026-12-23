import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MultiPolygon, Polygon } from 'geojson';
import { CartoApiService } from '@domains/carto/carto.api';
import { OpStore } from '@domains/op/op.store';
import { Site } from '@domains/sites/sites.models';
import { SiteStore } from '@domains/sites/sites.store';
import { ContourGeometry } from '@domains/carto/carto.models';
import { PdlsStore } from '@domains/pdls/pdls.store';

import { SitesMapStore } from './sites-map.store';

describe('SitesMapStore', () => {
  const contourPolygon: Polygon = {
    type: 'Polygon',
    coordinates: [
      [
        [0, 0],
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      ],
    ],
  };

  const siteEmprise: MultiPolygon = {
    type: 'MultiPolygon',
    coordinates: [
      [
        [
          [2, 2],
          [2, 3],
          [3, 3],
          [3, 2],
          [2, 2],
        ],
      ],
    ],
  };

  const mockSite = (overrides: Partial<Site> = {}): Site =>
    ({
      id: 'site-1',
      nom: 'Site 1',
      opId: 'op-1',
      estNonLocalise: false,
      emprise: siteEmprise,
      ...overrides,
    }) as Site;

  let contour: ReturnType<typeof signal<ContourGeometry | null>>;
  let isContourPending: ReturnType<typeof signal<boolean>>;
  let version: ReturnType<typeof signal<number>>;
  let entities: ReturnType<typeof signal<Site[]>>;
  let selectedOpData: ReturnType<
    typeof signal<{
      id: string;
    } | null>
  >;
  let selectedOpId: ReturnType<typeof signal<string | null>>;
  let selectedSite: ReturnType<typeof signal<Site | null>>;

  const setup = () => {
    contour = signal<ContourGeometry | null>(null);
    isContourPending = signal(false);
    version = signal(1);
    entities = signal<Site[]>([]);
    selectedOpData = signal<{
      id: string;
    } | null>(null);
    selectedOpId = signal<string | null>(null);
    selectedSite = signal<Site | null>(null);

    TestBed.configureTestingModule({
      providers: [
        SitesMapStore,
        { provide: CartoApiService, useValue: { contour, isContourPending, version } },
        {
          provide: SiteStore,
          useValue: { entities, selectedSite },
        },
        {
          provide: OpStore,
          useValue: { selectedOpData, selectedOpId },
        },
        {
          provide: PdlsStore,
          useValue: {
            pdlListEntityMap: signal({
              'pdl-1': { id: 'pdl-1', typeEnergie: 'gaz' },
              'pdl-2': { id: 'pdl-2', typeEnergie: 'electricite' },
              'pdl-3': { id: 'pdl-3', typeEnergie: 'electricite' },
            }),
            typeEnergieEntities: signal([
              { code: 'gaz', label: 'Gaz', iconName: 'gaz-generic' },
              { code: 'electricite', label: 'Électricité', iconName: 'electricty' },
            ]),
          },
        },
      ],
    });

    return TestBed.inject(SitesMapStore);
  };

  describe('opId', () => {
    it('should return the selected op id', () => {
      const store = setup();
      selectedOpData.set({ id: 'op-42' });

      expect(store.opId()).toBe('op-42');
    });

    it('should return null when no op is selected', () => {
      const store = setup();

      expect(store.opId()).toBeNull();
    });
  });

  describe('selectedSite', () => {
    it('should expose the selected site from site store', () => {
      const store = setup();
      const site = mockSite();
      selectedSite.set(site);

      expect(store.selectedSite()).toBe(site);
    });
  });

  describe('centerBounds', () => {
    it('should return the contour bbox when a contour is available', () => {
      const store = setup();
      contour.set(contourPolygon);

      expect(store.centerBounds()).toEqual([0, 0, 1, 1]);
    });

    it('should return null while the contour request is pending', () => {
      const store = setup();
      isContourPending.set(true);
      entities.set([mockSite()]);

      expect(store.centerBounds()).toBeNull();
    });

    it('should fall back to the localized sites bbox when no contour', () => {
      const store = setup();
      entities.set([mockSite()]);

      expect(store.centerBounds()).toEqual([2, 2, 3, 3]);
    });

    it('should return null when no contour and no localized sites', () => {
      const store = setup();

      expect(store.centerBounds()).toBeNull();
    });

    it('should ignore non-localized sites in the fallback', () => {
      const store = setup();
      entities.set([mockSite({ estNonLocalise: true })]);

      expect(store.centerBounds()).toBeNull();
    });

    it('should prefer the contour over the sites fallback', () => {
      const store = setup();
      contour.set(contourPolygon);
      entities.set([mockSite()]);

      expect(store.centerBounds()).toEqual([0, 0, 1, 1]);
    });
  });

  describe('selectedMiniFiche', () => {
    it('should be null when no site is selected', () => {
      const store = setup();

      expect(store.selectedMiniFiche()).toBeNull();
    });

    it('should describe a complete site with distinct energies', () => {
      const store = setup();
      const site = mockSite({
        usagePrincipal: 'ecole' as Site['usagePrincipal'],
        adressePrincipale: {
          numero: 12,
          nomVoie: 'avenue du Général de Gaulle',
          codePostal: '49650',
          codeInsee: '49049',
          nomCommune: 'Brain-sur-Allonnes',
          cleInteropBan: 'ban-1',
        } as Site['adressePrincipale'],
        surfaceTotale: 134200,
        surfacesManquantes: 2,
        pdls: [
          { id: 'pdl-1', pdlIdentifier: 'a' },
          { id: 'pdl-2', pdlIdentifier: 'b' },
          { id: 'pdl-3', pdlIdentifier: 'c' },
        ],
      });
      selectedSite.set(site);

      const fiche = store.selectedMiniFiche();

      expect(fiche?.adresse).toEqual({
        rue: '12, avenue du Général de Gaulle',
        commune: '49650 Brain-sur-Allonnes',
        estManuelle: false,
      });
      expect(fiche?.surface).toBe(134200);
      expect(fiche?.surfacesManquantes).toBe(2);
      expect(fiche?.pdlCount).toBe(3);
      expect(fiche?.energies.map(({ code }) => code).sort()).toEqual([
        'electricite',
        'gaz',
      ]);
    });

    it('should flag missing data and manual addresses', () => {
      const store = setup();
      selectedSite.set(
        mockSite({
          usagePrincipal: undefined,
          adresseManuelle: ' 3 rue des Lilas ',
          surfaceTotale: 0,
          pdls: [],
        }),
      );

      const fiche = store.selectedMiniFiche();

      expect(fiche?.usage).toBeNull();
      expect(fiche?.adresse).toEqual({
        rue: '3 rue des Lilas',
        commune: null,
        estManuelle: true,
      });
      expect(fiche?.surface).toBeNull();
      expect(fiche?.pdlCount).toBe(0);
      expect(fiche?.energies).toEqual([]);
    });
  });
});
