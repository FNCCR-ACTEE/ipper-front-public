import { TestBed } from '@angular/core/testing';
import { MultiPolygon } from 'geojson';
import { Parcelle } from '@domains/sites/site-creation.models';
import { SiteGeometriesService } from './site-geometries.service';

describe('SiteGeometriesService', () => {
  let service: SiteGeometriesService;

  function createMultiPolygon(): MultiPolygon {
    return {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [2.35, 48.85],
            [2.36, 48.85],
            [2.36, 48.86],
            [2.35, 48.86],
            [2.35, 48.85],
          ],
        ],
      ],
    };
  }

  function createParcelle(id: string, referenceCadastrale: string): Parcelle {
    return {
      id,
      referenceCadastrale,
      geom: createMultiPolygon(),
      adresseBan: [],
    };
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SiteGeometriesService],
    });
    service = TestBed.inject(SiteGeometriesService);
  });

  it('should initialize siteFeatureList with empty featureCollection', () => {
    const siteList = service.siteFeatureList();
    expect(siteList.type).toBe('FeatureCollection');
    expect(siteList.features).toEqual([]);
  });

  describe('addParcelleToSiteGeometries', () => {
    it('should add parcelle to site geometries', () => {
      service.addParcelleToSiteGeometries(createParcelle('parcelle-1', 'REF001'));

      const siteList = service.siteFeatureList();
      expect(siteList.features.length).toBe(1);
      expect(siteList.features[0].properties.parcelleId).toBe('REF001');
    });

    it('should add multiple parcelles sequentially', () => {
      service.addParcelleToSiteGeometries(createParcelle('parcelle-1', 'REF001'));
      service.addParcelleToSiteGeometries(createParcelle('parcelle-2', 'REF002'));

      expect(
        service.siteFeatureList().features.map((f) => f.properties.parcelleId),
      ).toEqual(['REF001', 'REF002']);
    });
  });

  describe('deleteParcelleFromSiteGeometries', () => {
    it('should delete parcelle from site geometries', () => {
      service.addParcelleToSiteGeometries(createParcelle('parcelle-1', 'REF001'));

      service.deleteParcelleFromSiteGeometries('REF001');

      expect(service.siteFeatureList().features.length).toBe(0);
    });

    it('should not affect other parcelles when deleting one', () => {
      service.addParcelleToSiteGeometries(createParcelle('parcelle-1', 'REF001'));
      service.addParcelleToSiteGeometries(createParcelle('parcelle-2', 'REF002'));

      service.deleteParcelleFromSiteGeometries('REF001');

      const siteList = service.siteFeatureList();
      expect(siteList.features.length).toBe(1);
      expect(siteList.features[0].properties.parcelleId).toBe('REF002');
    });

    it('should handle deletion of non-existent parcelle gracefully', () => {
      service.addParcelleToSiteGeometries(createParcelle('parcelle-1', 'REF001'));

      service.deleteParcelleFromSiteGeometries('NON_EXISTENT');

      expect(service.siteFeatureList().features.length).toBe(1);
    });
  });
});
