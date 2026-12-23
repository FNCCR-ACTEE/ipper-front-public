import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NotificationService } from '@shared/components/notification/notification.service';
import { LngLatBoundsLike } from 'maplibre-gl';
import { FeatureCollection, Point } from 'geojson';

import { SitePointProperties } from '@domains/carto/carto.models';
import { SiteStore } from '@domains/sites/sites.store';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import { MapScale, SitesMapRenderer } from './sites-map.renderer';
import { SitesMapStore } from './sites-map.store';
import { SitesMapFacade } from './sites-map.facade';

const pointFC = (...ids: string[]): FeatureCollection<Point, SitePointProperties> => ({
  type: 'FeatureCollection',
  features: ids.map((id) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [2, 48] },
    properties: { id, nom: id, usagePrincipal: 'autres' },
  })),
});

describe('SitesMapFacade', () => {
  const bounds: LngLatBoundsLike = [0, 0, 1, 1];

  let isLoaded: ReturnType<typeof signal<boolean>>;
  let scale: ReturnType<typeof signal<MapScale | null>>;
  let centerBounds: ReturnType<typeof signal<LngLatBoundsLike | null>>;
  let opId: ReturnType<typeof signal<string | null>>;
  let filteredSiteIds: ReturnType<typeof signal<string[]>>;
  let hasActiveFilters: ReturnType<typeof signal<boolean>>;
  let selectedSiteId: ReturnType<typeof signal<string | undefined>>;
  let sitesPoints: ReturnType<
    typeof signal<FeatureCollection<Point, SitePointProperties>>
  >;
  let serviceMock: {
    isLoaded: ReturnType<typeof signal<boolean>>;
    scale: ReturnType<typeof signal<MapScale | null>>;
    hoveredSite: ReturnType<typeof signal<null>>;
    sitesPoints: ReturnType<typeof signal<FeatureCollection<Point, SitePointProperties>>>;
    recenter: Mock;
    updateSitesPoints: Mock;
    setSelectedFeature: Mock;
    setVisibleSiteIds: Mock;
    attach: Mock;
    detach: Mock;
    zoomIn: Mock;
    zoomOut: Mock;
  };

  const setup = () => {
    isLoaded = signal(false);
    scale = signal<MapScale | null>(null);
    centerBounds = signal<LngLatBoundsLike | null>(null);
    opId = signal<string | null>(null);
    filteredSiteIds = signal<string[]>([]);
    hasActiveFilters = signal(false);
    selectedSiteId = signal<string | undefined>(undefined);
    const selectedFilter = signal<'all' | 'not-located' | 'custom'>('all');
    sitesPoints = signal<FeatureCollection<Point, SitePointProperties>>({
      type: 'FeatureCollection',
      features: [],
    });

    serviceMock = {
      isLoaded,
      scale,
      hoveredSite: signal(null),
      sitesPoints,
      recenter: vi.fn(),
      updateSitesPoints: vi.fn(),
      setSelectedFeature: vi.fn(),
      setVisibleSiteIds: vi.fn(),
      attach: vi.fn(),
      detach: vi.fn(),
      zoomIn: vi.fn(),
      zoomOut: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        SitesMapFacade,
        { provide: SitesMapRenderer, useValue: serviceMock },
        { provide: SitesMapStore, useValue: { centerBounds, opId } },
        {
          provide: SiteHeaderFacade,
          useValue: {
            selectedFilter,
            displayedSiteIds: filteredSiteIds,
            isNarrowed: hasActiveFilters,
          },
        },
        {
          provide: SiteStore,
          useValue: {
            selectedSiteId,
            entityMap: signal({
              // Vue "Tous mes sites" : on considère par défaut que les points sont localisés.
              a: { id: 'a', estNonLocalise: false },
              b: { id: 'b', estNonLocalise: false },
              c: { id: 'c', estNonLocalise: false },
              'site-1': { id: 'site-1', estNonLocalise: false },
              'site-2': { id: 'site-2', estNonLocalise: false },
            }),
            setSelectedSiteId: vi.fn(),
            update: vi.fn().mockResolvedValue({ status: 'success' }),
          },
        },
        {
          provide: NotificationService,
          useValue: { success: vi.fn() },
        },
        {
          provide: Router,
          useValue: {
            serializeUrl: vi.fn().mockReturnValue('/url'),
            createUrlTree: vi.fn(),
          },
        },
      ],
    });

    return TestBed.inject(SitesMapFacade);
  };

  it('should re-expose the service scale signal', () => {
    const facade = setup();
    const value: MapScale = { widthPx: 80, label: '1 km' };
    scale.set(value);

    expect(facade.scale()).toBe(value);
  });

  describe('centering effect', () => {
    it('should recenter once the map is loaded and bounds are known', () => {
      setup();
      isLoaded.set(true);
      opId.set('op-1');
      centerBounds.set(bounds);
      TestBed.tick();

      expect(serviceMock.recenter).toHaveBeenCalledWith(bounds);
    });

    it('should not recenter while the map is not loaded', () => {
      setup();
      centerBounds.set(bounds);
      TestBed.tick();

      expect(serviceMock.recenter).not.toHaveBeenCalled();
    });

    it('should recenter only once per op', () => {
      setup();
      isLoaded.set(true);
      opId.set('op-1');
      centerBounds.set(bounds);
      TestBed.tick();
      centerBounds.set([1, 1, 2, 2]);
      TestBed.tick();

      expect(serviceMock.recenter).toHaveBeenCalledTimes(1);
    });
  });

  describe('selection and visibility effect', () => {
    it('should sync selected feature when site selection changes', () => {
      setup();
      isLoaded.set(true);
      selectedSiteId.set('site-1');
      TestBed.tick();

      expect(serviceMock.setSelectedFeature).toHaveBeenCalledWith(null, 'site-1');
    });

    it('should update visible site ids once the map is loaded', () => {
      setup();
      isLoaded.set(true);
      filteredSiteIds.set(['site-1', 'site-2']);
      hasActiveFilters.set(true);
      TestBed.tick();

      expect(serviceMock.setVisibleSiteIds).toHaveBeenCalledWith(
        ['site-1', 'site-2'],
        true,
      );
    });

    it('should not update visible site ids while the map is not loaded', () => {
      setup();
      filteredSiteIds.set(['site-1']);
      TestBed.tick();

      expect(serviceMock.setVisibleSiteIds).not.toHaveBeenCalled();
    });

    it('should close the mini fiche when the selected site leaves the filtered list', () => {
      setup();
      const setSelectedSiteId = TestBed.inject(SiteStore).setSelectedSiteId as Mock;
      isLoaded.set(true);
      selectedSiteId.set('site-1');
      TestBed.tick();
      setSelectedSiteId.mockClear();

      hasActiveFilters.set(true);
      filteredSiteIds.set(['site-2']);
      TestBed.tick();

      expect(setSelectedSiteId).toHaveBeenCalledWith(undefined);
    });

    it('should keep the mini fiche open when the filtered list is recomputed with the selected site', () => {
      setup();
      const setSelectedSiteId = TestBed.inject(SiteStore).setSelectedSiteId as Mock;
      isLoaded.set(true);
      selectedSiteId.set('site-1');
      filteredSiteIds.set(['site-1', 'site-2']);
      TestBed.tick();
      setSelectedSiteId.mockClear();

      // Rechargement de la ressource sites après une mutation : nouvelle référence de
      // tableau, mêmes identifiants.
      filteredSiteIds.set(['site-1', 'site-2']);
      TestBed.tick();

      expect(setSelectedSiteId).not.toHaveBeenCalled();
    });
  });

  describe('sites points effect', () => {
    it('should update sites points with the full collection when no filters are active', () => {
      setup();
      isLoaded.set(true);
      sitesPoints.set(pointFC('a', 'b'));
      TestBed.tick();

      const passed = vi.mocked(serviceMock.updateSitesPoints).mock
        .lastCall![0] as FeatureCollection<Point, SitePointProperties>;
      expect(passed.features.map((f) => f.properties.id)).toEqual(['a', 'b']);
    });

    it('should restrict the collection to filtered site ids when filters are active', () => {
      setup();
      isLoaded.set(true);
      sitesPoints.set(pointFC('a', 'b', 'c'));
      hasActiveFilters.set(true);
      filteredSiteIds.set(['a', 'c']);
      TestBed.tick();

      const passed = vi.mocked(serviceMock.updateSitesPoints).mock
        .lastCall![0] as FeatureCollection<Point, SitePointProperties>;
      expect(passed.features.map((f) => f.properties.id)).toEqual(['a', 'c']);
    });

    it('should not update sites points while the map is not loaded', () => {
      setup();
      sitesPoints.set(pointFC('a'));
      TestBed.tick();

      expect(serviceMock.updateSitesPoints).not.toHaveBeenCalled();
    });
  });

  describe('delegation', () => {
    it('should delegate attach to the service', () => {
      const facade = setup();
      const host = document.createElement('div');
      facade.attach(host);

      expect(serviceMock.attach).toHaveBeenCalledWith(host);
    });

    it('should delegate detach, zoomIn and zoomOut to the service', () => {
      const facade = setup();
      facade.detach();
      facade.zoomIn();
      facade.zoomOut();

      expect(serviceMock.detach).toHaveBeenCalled();
      expect(serviceMock.zoomIn).toHaveBeenCalled();
      expect(serviceMock.zoomOut).toHaveBeenCalled();
    });
  });
});
