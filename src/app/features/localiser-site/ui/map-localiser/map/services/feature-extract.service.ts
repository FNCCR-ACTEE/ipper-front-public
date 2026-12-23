import { Injectable } from '@angular/core';
import maplibregl from 'maplibre-gl';
import { feature, featureCollection, union, intersect, area, bbox } from '@turf/turf';
import type { FilterSpecification } from 'maplibre-gl';
import { captureException } from '@sentry/angular';
import type {
  Geometry,
  Polygon,
  MultiPolygon,
  Feature,
  FeatureCollection,
} from 'geojson';
import { Tools } from '@shared/tools/tools';
import { Parcelle } from '@domains/sites/site-creation.models';
import { LayerIds, SourceIds, SourceLayerIds } from '../constants/layer-ids';
import { MAP_CONFIG } from '../constants/map-config';

@Injectable()
export class FeatureExtractService {
  private map!: maplibregl.Map;

  initialize(map: maplibregl.Map): void {
    this.map = map;
  }

  private getParcelleFeatures(idu: string): maplibregl.GeoJSONFeature[] {
    return this.map.querySourceFeatures(SourceIds.PCI, {
      sourceLayer: SourceLayerIds.PARCELLE,
      filter: ['==', 'idu', idu] as FilterSpecification,
    });
  }

  private mergeParcelleGeometries(
    features: maplibregl.GeoJSONFeature[],
  ): Geometry | null {
    if (features.length === 0) {
      return null;
    }

    if (features.length === 1) {
      return features[0].geometry as Geometry;
    }

    const turfFeatures = features.map((f) =>
      feature(f.geometry as Polygon | MultiPolygon),
    );
    const unionResult = union(featureCollection(turfFeatures));
    return unionResult?.geometry ?? null;
  }

  getParcelleFromMap(idu: string): Parcelle | null {
    const features = this.getParcelleFeatures(idu);
    const geometry = this.mergeParcelleGeometries(features);

    if (!geometry) {
      return null;
    }

    return {
      id: idu,
      referenceCadastrale: idu,
      geom: Tools.convertToMultiPolygon(geometry as Polygon | MultiPolygon),
      adresseBan: [],
    };
  }

  getRnbIdsForParcelle(idu: string): string[] {
    return this.calculateRnbIds(idu);
  }

  getParcelleFeature(idu: string): FeatureCollection {
    const features = this.getParcelleFeatures(idu);

    if (features.length === 0) {
      return { type: 'FeatureCollection', features: [] };
    }

    const turfFeature =
      features.length === 1
        ? feature(features[0].geometry as Polygon | MultiPolygon)
        : union(
            featureCollection(
              features.map((f) => feature(f.geometry as Polygon | MultiPolygon)),
            ),
          );

    if (!turfFeature) {
      return { type: 'FeatureCollection', features: [] };
    }

    turfFeature.properties = features[0].properties;

    return {
      type: 'FeatureCollection',
      features: [turfFeature],
    };
  }

  private doBboxesIntersect(bbox1: number[], bbox2: number[]): boolean {
    return !(
      bbox1[0] > bbox2[2] ||
      bbox1[2] < bbox2[0] ||
      bbox1[1] > bbox2[3] ||
      bbox1[3] < bbox2[1]
    );
  }

  private calculateIntersectionRatio(
    rnbGeom: Feature<Polygon | MultiPolygon>,
    parcelleGeom: Feature<Polygon | MultiPolygon>,
  ): number | null {
    try {
      const intersection = intersect(featureCollection([rnbGeom, parcelleGeom]));

      if (!intersection) {
        return null;
      }

      const intersectionArea = area(intersection);
      const rnbArea = area(rnbGeom);

      return intersectionArea / rnbArea;
    } catch (error) {
      console.warn('[featureExtractService] Error in geometric calculation:', error);
      captureException(error, {
        tags: { feature: 'feature-extract', operation: 'geometric-calculation' },
        level: 'warning',
      });
      return null;
    }
  }

  public getRnbFeatureCollectionForParcelles(idus: string[]): FeatureCollection {
    const features: Feature[] = [];
    const seenIds = new Set<string>();

    for (const idu of idus) {
      const parcelleFeatures = this.getParcelleFeatures(idu);
      if (parcelleFeatures.length === 0) continue;

      const turfParcelle =
        parcelleFeatures.length === 1
          ? feature(parcelleFeatures[0].geometry as Polygon | MultiPolygon)
          : union(
              featureCollection(
                parcelleFeatures.map((f) =>
                  feature(f.geometry as Polygon | MultiPolygon),
                ),
              ),
            );

      if (!turfParcelle) continue;

      this.collectIntersectingRnbs(turfParcelle, features, seenIds);
    }

    return { type: 'FeatureCollection', features };
  }

  public getRnbFeatureCollectionForGeometries(
    geometries: (Polygon | MultiPolygon)[],
  ): FeatureCollection {
    const features: Feature[] = [];
    const seenIds = new Set<string>();

    for (const geometry of geometries) {
      this.collectIntersectingRnbs(feature(geometry), features, seenIds);
    }

    return { type: 'FeatureCollection', features };
  }

  private collectIntersectingRnbs(
    areaGeom: Feature<Polygon | MultiPolygon>,
    features: Feature[],
    seenIds: Set<string>,
  ): void {
    const areaBbox = bbox(areaGeom);
    const sw = this.map.project([areaBbox[0], areaBbox[1]]);
    const ne = this.map.project([areaBbox[2], areaBbox[3]]);

    const rnbFeatures = this.map.queryRenderedFeatures(
      [
        [sw.x, sw.y],
        [ne.x, ne.y],
      ],
      {
        layers: [LayerIds.RNB_FILL],
      },
    );

    for (const rnbFeat of rnbFeatures) {
      const rnbId = rnbFeat.properties?.['rnb_id'];
      if (!rnbId || seenIds.has(rnbId)) continue;

      const rnbGeom = feature(rnbFeat.geometry as Polygon | MultiPolygon);
      const ratio = this.calculateIntersectionRatio(rnbGeom, areaGeom);

      if (ratio !== null && ratio >= MAP_CONFIG.RNB_INTERSECTION_THRESHOLD) {
        seenIds.add(rnbId);
        features.push(rnbGeom);
      }
    }
  }

  private calculateRnbIds(idu: string): string[] {
    const parcelleFeatures = this.getParcelleFeatures(idu);

    if (parcelleFeatures.length === 0) {
      return [];
    }

    // Fusionne les géométries de la parcelle
    const turfFeature =
      parcelleFeatures.length === 1
        ? feature(parcelleFeatures[0].geometry as Polygon | MultiPolygon)
        : union(
            featureCollection(
              parcelleFeatures.map((f) => feature(f.geometry as Polygon | MultiPolygon)),
            ),
          );

    if (!turfFeature) {
      return [];
    }

    const parcelleBbox = bbox(turfFeature);

    // Convertit le bbox géographique en coordonnées pixel pour la requête
    const sw = this.map.project([parcelleBbox[0], parcelleBbox[1]]);
    const ne = this.map.project([parcelleBbox[2], parcelleBbox[3]]);

    // Récupère tous les bâtiments RNB dans la zone de la parcelle
    const rnbFeatures = this.map.queryRenderedFeatures(
      [
        [sw.x, sw.y],
        [ne.x, ne.y],
      ],
      {
        layers: [LayerIds.RNB_FILL],
      },
    );

    const rnbIds: string[] = [];

    for (const rnbFeature of rnbFeatures) {
      const rnbGeom = rnbFeature.geometry as Geometry;
      const rnbBbox = bbox(rnbGeom);

      // Optimisation : vérifier d'abord les bbox
      if (!this.doBboxesIntersect(rnbBbox, parcelleBbox)) {
        continue;
      }

      const rnbTurfFeature = feature(rnbGeom as Polygon | MultiPolygon);
      const intersectionRatio = this.calculateIntersectionRatio(
        rnbTurfFeature,
        turfFeature,
      );

      if (
        intersectionRatio &&
        intersectionRatio >= MAP_CONFIG.RNB_INTERSECTION_THRESHOLD
      ) {
        const rnbId = rnbFeature.properties['rnb_id'];
        if (rnbId && !rnbIds.includes(rnbId)) {
          rnbIds.push(rnbId);
        }
      }
    }

    return rnbIds;
  }
}
