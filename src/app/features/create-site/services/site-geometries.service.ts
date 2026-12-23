import { Injectable, signal } from '@angular/core';
import { Parcelle } from '@domains/sites/site-creation.models';
import { feature, featureCollection } from '@turf/turf';
import { FeatureCollection, MultiPolygon } from 'geojson';

@Injectable()
export class SiteGeometriesService {
  public readonly siteFeatureList = signal<
    FeatureCollection<MultiPolygon, { parcelleId: string }>
  >(featureCollection([]));

  public addParcelleToSiteGeometries(parcelle: Parcelle): void {
    this.siteFeatureList.update((fc) => ({
      ...fc,
      features: [
        ...fc.features,
        feature(parcelle.geom, { parcelleId: parcelle.referenceCadastrale }),
      ],
    }));
  }

  public deleteParcelleFromSiteGeometries(parcelleId: string): void {
    this.siteFeatureList.update((fc) => ({
      ...fc,
      features: fc.features.filter(
        (parcelle) => parcelle.properties.parcelleId !== parcelleId,
      ),
    }));
  }
}
