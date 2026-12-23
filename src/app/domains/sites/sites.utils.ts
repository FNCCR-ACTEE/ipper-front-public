import {
  Batiment,
  BatimentListPerSite,
  BatimentMapMarker,
  BatimentMapProperties,
} from '@domains/batiment/batiment.model';
import { EntityMap } from '@ngrx/signals/entities';
import { FeatureCollection, GeoJsonProperties } from 'geojson';
import { Geometry } from 'geojson';
import { feature } from '@turf/turf';
import { SelectedSiteDisplay } from '@domains/sites/selected-site-display.model';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { Site } from './sites.models';

export const batimentShapes = (
  siteId: string | undefined,
  batimentsEntityMap: EntityMap<BatimentListPerSite>,
  getMarker?: (batiment: Batiment, index: number) => BatimentMapMarker | undefined,
): FeatureCollection<Geometry, BatimentMapProperties> & { id?: string } => {
  const emptyFeatureCollection: FeatureCollection<Geometry, BatimentMapProperties> = {
    type: 'FeatureCollection',
    features: [],
  };
  if (siteId) {
    const batiments = batimentsEntityMap[siteId];
    if (batiments) {
      return {
        ...emptyFeatureCollection,
        id: batiments.id,
        features: batiments.batiments.map((b, index) => ({
          ...feature(b.emprise ?? null, {
            ...b,
            emprise: undefined,
            marker: getMarker?.(b, index),
          }),
          id: b.id,
        })),
      };
    }
    return emptyFeatureCollection;
  }
  return emptyFeatureCollection;
};

export const siteShapes = (
  site: Site | null,
  selectedBatiment?: string | null,
): FeatureCollection<Geometry, GeoJsonProperties> | null => {
  if (!site?.emprise) return null;
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: site.emprise,
        properties: {
          ...site,
          emprise: undefined,
          selected: !selectedBatiment,
        },
      },
    ],
  };
};

export const getSelectedSiteWithPdlData = (
  site: Site | null,
  pdls: PointDeLivraison[],
): SelectedSiteDisplay | null => {
  if (!site) return null;

  const pdlData = pdls
    .filter((pdl) => site.pdls.some((sitePdl) => sitePdl.id === pdl.id))
    .map((pdl) => {
      const siteDistribution = pdl.distribution.items.find(
        (distribution) => distribution.siteId === site.id,
      );
      return {
        id: pdl.id,
        pdlIdentifier: pdl.pdlIdentifier,
        typeEnergie: pdl.typeEnergie,
        site: {
          name: siteDistribution?.siteName ?? '',
          id: siteDistribution?.siteId ?? '',
          distribution: siteDistribution?.batiments ?? [],
        },
      };
    });

  return {
    ...site,
    pdlData,
  };
};
