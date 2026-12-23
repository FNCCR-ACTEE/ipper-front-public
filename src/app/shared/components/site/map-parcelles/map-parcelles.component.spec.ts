import { ComponentFixture, TestBed } from '@angular/core/testing';
import { inputBinding, signal } from '@angular/core';
import { FeatureCollection, MultiPolygon } from 'geojson';
import { feature, featureCollection } from '@turf/turf';
import { MapParcellesComponent } from './map-parcelles.component';
import { DefinitionParcelleMap } from './map-parcelles.map';
import { MapParcellesContext } from './map/map-parcelles.context';

type SiteShape = FeatureCollection<MultiPolygon, { parcelleId: string }>;

const PARCELLE_SHAPE: SiteShape = featureCollection([
  feature<MultiPolygon, { parcelleId: string }>(
    {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [2.35, 48.85],
            [2.351, 48.85],
            [2.351, 48.851],
            [2.35, 48.851],
            [2.35, 48.85],
          ],
        ],
      ],
    },
    { parcelleId: '940800000C0051' },
  ),
]);

const ADRESSE_COORDINATES: [number, number] = [2.4, 48.9];

describe('MapParcellesComponent', () => {
  let fixture: ComponentFixture<MapParcellesComponent>;
  let mapServiceMock: {
    mapLoaded: ReturnType<typeof signal<boolean>>;
    lastCoordinates: ReturnType<typeof signal<[number, number] | null>>;
    selectedParcelle: ReturnType<typeof signal<null>>;
    init: ReturnType<typeof vi.fn>;
    centerMap: ReturnType<typeof vi.fn>;
    fitToParcelles: ReturnType<typeof vi.fn>;
    enableInteractions: ReturnType<typeof vi.fn>;
    disableInteractions: ReturnType<typeof vi.fn>;
    clearCurrentSelection: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
  };
  let siteShape: ReturnType<typeof signal<SiteShape>>;
  let mapCenter: ReturnType<typeof signal<[number, number] | null>>;

  beforeEach(async () => {
    mapServiceMock = {
      mapLoaded: signal(false),
      lastCoordinates: signal(null),
      selectedParcelle: signal(null),
      init: vi.fn(),
      centerMap: vi.fn(),
      fitToParcelles: vi.fn(),
      enableInteractions: vi.fn(),
      disableInteractions: vi.fn(),
      clearCurrentSelection: vi.fn(),
      destroy: vi.fn(),
    };
    siteShape = signal<SiteShape>(featureCollection([]));
    mapCenter = signal<[number, number] | null>(ADRESSE_COORDINATES);

    await TestBed.configureTestingModule({
      imports: [MapParcellesComponent],
    })
      .overrideComponent(MapParcellesComponent, {
        set: {
          imports: [],
          providers: [
            MapParcellesContext,
            { provide: DefinitionParcelleMap, useValue: mapServiceMock },
          ],
          template: '<div #mapContainer></div>',
        },
      })
      .compileComponents();
  });

  function createComponent(): void {
    fixture = TestBed.createComponent(MapParcellesComponent, {
      bindings: [
        inputBinding('parcelles', () => []),
        inputBinding('siteShape', siteShape),
        inputBinding('mapCenter', mapCenter),
        inputBinding('interactive', () => false),
      ],
    });
    fixture.detectChanges();
  }

  it('cadre la carte sur les parcelles déjà sélectionnées au chargement (retour depuis l’étape RNB)', () => {
    // Arrange
    siteShape.set(PARCELLE_SHAPE);
    createComponent();

    // Act
    mapServiceMock.mapLoaded.set(true);
    fixture.detectChanges();

    // Assert
    expect(mapServiceMock.fitToParcelles).toHaveBeenCalledWith(PARCELLE_SHAPE);
    expect(mapServiceMock.centerMap).not.toHaveBeenCalled();
  });

  it('centre la carte sur la localisation saisie quand aucune parcelle n’est sélectionnée', () => {
    // Arrange
    createComponent();

    // Act
    mapServiceMock.mapLoaded.set(true);
    fixture.detectChanges();

    // Assert
    expect(mapServiceMock.centerMap).toHaveBeenCalledWith(ADRESSE_COORDINATES);
    expect(mapServiceMock.fitToParcelles).not.toHaveBeenCalled();
  });

  it('ne recadre pas sur les parcelles quand elles changent après le chargement', () => {
    // Arrange
    createComponent();
    mapServiceMock.mapLoaded.set(true);
    fixture.detectChanges();
    mapServiceMock.centerMap.mockClear();

    // Act
    siteShape.set(PARCELLE_SHAPE);
    fixture.detectChanges();

    // Assert
    expect(mapServiceMock.fitToParcelles).not.toHaveBeenCalled();
    expect(mapServiceMock.centerMap).not.toHaveBeenCalled();
  });

  it('recentre sur une nouvelle localisation saisie après le cadrage initial', () => {
    // Arrange
    siteShape.set(PARCELLE_SHAPE);
    createComponent();
    mapServiceMock.mapLoaded.set(true);
    fixture.detectChanges();
    const nouvelleAdresse: [number, number] = [2.5, 49];

    // Act
    mapCenter.set(nouvelleAdresse);
    fixture.detectChanges();

    // Assert
    expect(mapServiceMock.centerMap).toHaveBeenCalledWith(nouvelleAdresse);
  });
});
