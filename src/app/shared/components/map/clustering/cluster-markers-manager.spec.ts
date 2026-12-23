import type { Feature, Point } from 'geojson';
import maplibregl from 'maplibre-gl';
import { ClusterMarkersManager } from './cluster-markers-manager';

const markers: FakeMarker[] = [];

// MapLibre n'est pas instanciable en jsdom (WebGL) : seuls les Marker sont simulés.
// La substitution se fait sur la propriété plutôt que via `vi.mock` : avec
// `isolate: false`, le module maplibre-gl est partagé entre fichiers de test et déjà
// chargé quand un autre spec l'importe en premier, ce qui rendrait le mock inopérant.
class FakeMarker {
  element: HTMLElement;
  lngLat: [number, number] = [0, 0];
  removed = false;
  setLngLatCalls = 0;

  constructor(options: { element: HTMLElement }) {
    this.element = options.element;
    markers.push(this);
  }

  setLngLat(lngLat: [number, number]): this {
    this.setLngLatCalls += 1;
    this.lngLat = lngLat;
    return this;
  }

  getLngLat(): { lng: number; lat: number } {
    return { lng: this.lngLat[0], lat: this.lngLat[1] };
  }

  getElement(): HTMLElement {
    return this.element;
  }

  addTo(): this {
    return this;
  }

  remove(): this {
    this.removed = true;
    return this;
  }
}

interface SiteProperties {
  id: string;
  nom: string;
}

const point = (
  id: string,
  coordinates: [number, number] = [2, 48],
): Feature<Point, SiteProperties> => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates },
  properties: { id, nom: id },
});

const cluster = (
  clusterId: number,
  count: number,
  coordinates: [number, number] = [2, 48],
) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates },
  properties: { cluster: true, cluster_id: clusterId, point_count: count },
});

class FakeMap {
  features: unknown[] = [];
  zoom = 10;
  private _render?: () => void;

  on(event: string, handler: () => void): void {
    if (event === 'render') {
      this._render = handler;
    }
  }

  off(): void {
    this._render = undefined;
  }

  getSource(): undefined {
    return undefined;
  }

  addSource = vi.fn();
  addLayer = vi.fn();
  easeTo = vi.fn();

  getLayer(): undefined {
    return undefined;
  }

  getZoom(): number {
    return this.zoom;
  }

  isSourceLoaded(): boolean {
    return true;
  }

  querySourceFeatures(): unknown[] {
    return this.features;
  }

  tick(): void {
    this._render?.();
  }
}

const emptyCollection = { type: 'FeatureCollection' as const, features: [] };

const countOf = (marker: FakeMarker): string | null | undefined =>
  marker.getElement().querySelector('.ipper-cluster__count')?.textContent;

const setMarkerClass = (value: unknown): void => {
  Object.defineProperty(maplibregl, 'Marker', {
    value,
    configurable: true,
    writable: true,
  });
};

describe('ClusterMarkersManager', () => {
  let map: FakeMap;
  let realMarker: unknown;

  beforeEach(() => {
    realMarker = maplibregl.Marker;
    setMarkerClass(FakeMarker);
  });

  afterEach(() => {
    setMarkerClass(realMarker);
  });

  const setup = (overrides = {}) => {
    markers.length = 0;
    map = new FakeMap();
    const manager = new ClusterMarkersManager<SiteProperties>(map as never, {
      sourceId: 'sites-points',
      switchZoom: 14,
      createPointElement: () => document.createElement('div'),
      pointId: (feature) => feature.properties.id,
      ...overrides,
    });
    manager.setData(emptyCollection);
    return manager;
  };

  it('creates one marker per source feature', () => {
    setup();

    map.features = [point('site-1'), point('site-2', [3, 49])];
    map.tick();

    expect(markers).toHaveLength(2);
  });

  it('updates the count of an existing cluster marker', () => {
    setup();

    map.features = [cluster(1, 3)];
    map.tick();

    expect(countOf(markers[0])).toBe('3');

    map.features = [cluster(1, 4)];
    map.tick();

    expect(markers).toHaveLength(1);
    expect(markers[0].removed).toBe(false);
    expect(countOf(markers[0])).toBe('4');
  });

  it('refreshes the size class when the cluster grows across a threshold', () => {
    setup();

    map.features = [cluster(1, 9)];
    map.tick();
    map.features = [cluster(1, 10)];
    map.tick();

    const element = markers[0].getElement();

    expect(element.classList.contains('ipper-cluster--m')).toBe(true);
    expect(element.classList.contains('ipper-cluster--s')).toBe(false);
  });

  it('moves an existing marker only when its coordinates change', () => {
    setup();

    map.features = [point('site-1', [2, 48])];
    map.tick();
    const callsAfterCreation = markers[0].setLngLatCalls;

    map.tick();

    expect(markers[0].setLngLatCalls).toBe(callsAfterCreation);

    map.features = [point('site-1', [3, 49])];
    map.tick();

    expect(markers).toHaveLength(1);
    expect(markers[0].setLngLatCalls).toBe(callsAfterCreation + 1);
    expect(markers[0].lngLat).toEqual([3, 49]);
  });

  it('removes markers that disappear from the source', () => {
    setup();

    map.features = [point('site-1'), point('site-2', [3, 49])];
    map.tick();

    map.features = [point('site-1')];
    map.tick();

    expect(markers[0].removed).toBe(false);
    expect(markers[1].removed).toBe(true);
  });

  it('clears every marker above the switch zoom', () => {
    setup();

    map.features = [point('site-1')];
    map.tick();

    map.zoom = 15;
    map.tick();

    expect(markers[0].removed).toBe(true);
  });

  it('passes the latest feature to the point click handler', () => {
    const onPointClick = vi.fn();
    setup({ onPointClick });

    map.features = [point('site-1', [2, 48])];
    map.tick();
    map.features = [point('site-1', [3, 49])];
    map.tick();

    markers[0].getElement().click();

    expect(onPointClick).toHaveBeenCalledWith(
      expect.objectContaining({
        geometry: expect.objectContaining({ coordinates: [3, 49] }),
      }),
    );
  });
});
