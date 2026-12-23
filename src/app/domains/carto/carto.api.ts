import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { httpResource } from '@angular/common/http';
import { FeatureCollection, Point } from 'geojson';
import { Events } from '@ngrx/signals/events';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import { TypeOP } from '@domains/op/op.models';
import { siteCartoEvents } from '@domains/sites/sites.events';
import { CartoLayer, ContourGeometry, SitePointProperties } from './carto.models';

const GEO_API_BASE = 'https://geo.api.gouv.fr';

const EMPTY_POINTS: FeatureCollection<Point, SitePointProperties> = {
  type: 'FeatureCollection',
  features: [],
};

// Types dont l'identifiant (SIREN = op.id) correspond au code EPCI de geo.api.gouv.fr.
const EPCI_TYPES: readonly TypeOP[] = [
  TypeOP.CC,
  TypeOP.CU,
  TypeOP.CA,
  TypeOP.METRO,
  TypeOP.EPCI_SFP,
  TypeOP.EPT,
];

/**
 * Données cartographiques de la collectivité active :
 * - `contour` administratif (commune/EPCI) via l'API publique geo.api.gouv.fr ;
 * - `buildTileUrl` : URL des tuiles vectorielles MVT servies par le backend (scopées par opId).
 *
 * Seuls commune et EPCI sont résolus par SIREN ; les autres types ne déclenchent aucune requête.
 */
@Injectable({ providedIn: 'root' })
export class CartoApiService {
  private readonly _opStore = inject(OpStore);
  private readonly _events = inject(Events);

  // Porté par l'URL des points et des tuiles : seul moyen de contourner le cache HTTP
  // du navigateur, les .mvt étant chargées par MapLibre hors HttpClient. L'horodatage
  // garantit qu'un rechargement de page ne retombe jamais sur une URL déjà en cache.
  private readonly _version = signal(Date.now());

  readonly version = this._version.asReadonly();

  constructor() {
    this._events
      .on(...siteCartoEvents)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this._version.set(Date.now()));
  }

  private readonly _boundaryResource = httpResource<FeatureCollection>(() => {
    const op = this._opStore.selectedOpData();
    const siren = op?.id ?? null;
    const typeOp = op?.typeOp ?? null;
    if (!siren || !typeOp) {
      return undefined;
    }
    const commonParams: Record<string, string> = {
      geometry: 'contour',
      format: 'geojson',
    };
    if (typeOp === TypeOP.COMMUNE) {
      return { url: `${GEO_API_BASE}/communes`, params: { ...commonParams, siren } };
    }
    if (EPCI_TYPES.includes(typeOp)) {
      return { url: `${GEO_API_BASE}/epcis`, params: { ...commonParams, code: siren } };
    }
    return undefined;
  });

  readonly contour = computed<ContourGeometry | null>(() => {
    const geometry = this._boundaryResource.hasValue()
      ? this._boundaryResource.value().features?.[0]?.geometry
      : undefined;
    return geometry?.type === 'Polygon' || geometry?.type === 'MultiPolygon'
      ? geometry
      : null;
  });

  readonly isContourPending = computed(() => this._boundaryResource.isLoading());

  private readonly _sitesPointsResource = httpResource<
    FeatureCollection<Point, SitePointProperties>
  >(() => {
    const opId = this._opStore.selectedOpData()?.id ?? null;
    if (!opId) {
      return undefined;
    }
    return {
      url: ApiBaseService.buildApiUrl('carto/sites/points'),
      params: { opId, v: this._version() },
    };
  });

  readonly sitesPoints = computed<FeatureCollection<Point, SitePointProperties>>(() =>
    this._sitesPointsResource.hasValue()
      ? this._sitesPointsResource.value()
      : EMPTY_POINTS,
  );

  buildTileUrl(layer: CartoLayer, opId: string): string {
    const base = ApiBaseService.buildApiUrl(`carto/tiles/${layer}/{z}/{x}/{y}.mvt`);
    const absolute = base.startsWith('/') ? `${location.origin}${base}` : base;
    return `${absolute}?opId=${opId}&v=${this._version()}`;
  }
}
