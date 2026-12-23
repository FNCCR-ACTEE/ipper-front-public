import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { LngLatBounds, LngLatLike } from 'maplibre-gl';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { Parcelle } from '@domains/sites/site-creation.models';
import {
  AdresseGeoResponse,
  AdresseSearchService,
} from '@features/localiser-site/adresse-search.service';
import { LocaliserSiteFacade } from '@features/localiser-site/localiser-site.facade';
import {
  SiteProbableLocationService,
  UnlocatedSitePointProperties,
} from '@features/localiser-site/site-probable-location.service';
import {
  CLUSTER_MAX_ZOOM,
  CLUSTER_RADIUS,
} from '@features/sites-map-wrapper/ui/sites-map/carto-layers.styles';
import {
  ClusterMarkersManager,
  buildUnlocatedSiteMarkerElement,
} from '@shared/components/map/clustering';
import { ValidationSiteEffectComponent } from './validation-site-effect.component';
import { DefinitionParcelleMap } from './map-localiser.map';
import { FeatureExtractService } from './map/services/feature-extract.service';
import { MapLayerManagerService } from './map/services/map-layer-manager.service';
import { MapInteractionService } from './map/services/map-interaction.service';
import { ParcelleMarkerService } from './map/services/parcelle-marker.service';
import { MAP_CONFIG } from './map/constants/map-config';

const UNLOCATED_SITES_POINTS_SOURCE = 'unlocated-sites-points';
const SITE_FOCUS_ZOOM = 16;
const SITE_FOCUS_ANIMATION_MS = 1400;

@Component({
  selector: 'ipper-map-localiser',
  imports: [
    ButtonComponent,
    IconComponent,
    InputComponent,
    ListboxComponent,
    ListboxItemComponent,
    FormField,
    ValidationSiteEffectComponent,
  ],
  providers: [
    DefinitionParcelleMap,
    FeatureExtractService,
    MapLayerManagerService,
    MapInteractionService,
    ParcelleMarkerService,
  ],
  templateUrl: './map-localiser.component.html',
  styleUrl: './map-localiser.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapLocaliserComponent {
  readonly mapCenter = model<[number, number] | null>();
  readonly interactive = input(true, { transform: booleanAttribute });

  private readonly _mapService = inject(DefinitionParcelleMap);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _facade = inject(LocaliserSiteFacade);
  private readonly _adresseSearchService = inject(AdresseSearchService);
  private readonly _probableLocations = inject(SiteProbableLocationService);
  private readonly _featureExtractService = inject(FeatureExtractService);
  private readonly _mapLayerManager = inject(MapLayerManagerService);
  private readonly _mapContainer = viewChild<ElementRef<HTMLElement>>('mapContainer');
  private readonly _searchListbox = viewChild('searchListbox', {
    read: ElementRef,
  });
  private readonly _parcelleMarkerService = inject(ParcelleMarkerService);
  private _clusterManager?: ClusterMarkersManager<UnlocatedSitePointProperties>;
  private _hasFitBounds = false;
  private readonly _mapLoaded = this._mapService.mapLoaded;
  protected readonly selectedSiteId = this._facade.selectedSiteId;
  private readonly _expandedSiteId = this._facade.expandedSiteId;
  private readonly _localizedSites = this._facade.localizedSites;
  private readonly _selectedLocalizedEmprise = this._facade.selectedLocalizedEmprise;
  protected readonly parcellesForm = this._facade.form.parcelles().value;
  protected readonly selectedParcelle = this._mapService.selectedParcelle;

  protected readonly searchForm = form(this._adresseSearchService.searchQuery);
  protected readonly searchQuery = this._adresseSearchService.searchQuery;
  protected readonly searchResults = this._adresseSearchService.searchResults;

  protected readonly mapLoading = computed(() => !this._mapLoaded());

  constructor() {
    afterNextRender({
      write: () => {
        const container = this._mapContainer();

        if (container !== undefined) {
          this._mapService.init(container.nativeElement);
        }
      },
    });

    effect(() => {
      const coordinates = this.mapCenter();
      const mapLoaded = this._mapLoaded();
      if (mapLoaded && coordinates !== null && coordinates !== undefined) {
        this._mapService.centerMap(coordinates);
      }
    });

    effect(() => {
      const siteId = this._expandedSiteId();
      const mapLoaded = this._mapLoaded();
      this._probableLocations.locations();

      if (!mapLoaded || !siteId) {
        return;
      }

      const coords = this._probableLocations.locationForSite(siteId);
      if (coords) {
        this._mapService.centerMap(coords, SITE_FOCUS_ZOOM);
      }
    });

    effect(() => {
      const points = this._probableLocations.points();
      const mapLoaded = this._mapLoaded();

      if (!mapLoaded) {
        return;
      }

      this._clusterManager ??= new ClusterMarkersManager<UnlocatedSitePointProperties>(
        this._mapService.map,
        {
          sourceId: UNLOCATED_SITES_POINTS_SOURCE,
          clusterRadius: CLUSTER_RADIUS,
          clusterMaxZoom: CLUSTER_MAX_ZOOM,
          switchZoom: MAP_CONFIG.UNLOCATED_MARKERS_SWITCH_ZOOM,
          pointAnchor: 'center',
          createPointElement: (feature) =>
            buildUnlocatedSiteMarkerElement(feature.properties),
          pointId: (feature) => feature.properties.id,
          onPointClick: (feature) => {
            this._facade.expandSite(feature.properties.id);
            this._facade.startPointingOnMap(feature.properties.id);
            this._mapService.map.easeTo({
              center: feature.geometry.coordinates as LngLatLike,
              zoom: SITE_FOCUS_ZOOM,
              duration: SITE_FOCUS_ANIMATION_MS,
            });
          },
        },
      );
      this._clusterManager.setData(points);

      if (!this._hasFitBounds && points.features.length > 0) {
        this._hasFitBounds = true;
        this._fitToPoints(points.features);
      }
    });

    effect(() => {
      const parcelles = this.parcellesForm();
      const mapLoaded = this._mapLoaded();

      if (!mapLoaded) return;

      const features = parcelles.flatMap((idu) => {
        const parcelle = this._featureExtractService.getParcelleFromMap(idu);
        if (!parcelle?.geom) return [];
        return [
          {
            type: 'Feature' as const,
            geometry: parcelle.geom,
            properties: { parcelleId: idu },
          },
        ];
      });

      const selectedParcelles = {
        type: 'FeatureCollection' as const,
        features,
      };

      this._mapLayerManager.updateSelectedParcellesLayers(selectedParcelles);

      this._mapLayerManager.updateSelectedRnbLayer(
        this._featureExtractService.getRnbFeatureCollectionForParcelles(parcelles),
      );

      this._parcelleMarkerService.updateParcelleMarkers(selectedParcelles);
    });

    effect(() => {
      const parcelles = this.parcellesForm();
      const selectedSiteId = this.selectedSiteId();
      const mapLoaded = this._mapLoaded();
      this._mapService.mapIdleTick();

      if (!mapLoaded || !selectedSiteId || parcelles.length === 0) {
        return;
      }

      const parcelleObjects = parcelles
        .map((referenceCadastrale) =>
          this._featureExtractService.getParcelleFromMap(referenceCadastrale),
        )
        .filter((parcelle): parcelle is Parcelle => parcelle !== null);

      if (parcelleObjects.length === 0) {
        return;
      }

      if (this._facade.form.emprise().value() === null) {
        this._facade.syncEmpriseFromParcelles(parcelleObjects);
      }
    });

    effect(() => {
      const sites = this._localizedSites();
      const mapLoaded = this._mapLoaded();

      if (!mapLoaded) return;

      const features = sites
        .filter((site) => site.emprise)
        .map((site) => ({
          type: 'Feature' as const,
          geometry: site.emprise,
          properties: { id: site.id },
        }));

      this._mapLayerManager.updateLocalizedSiteLayers({
        type: 'FeatureCollection',
        features,
      });

      const refreshLocalizedRnbs = () => {
        this._mapLayerManager.updateLocalizedRnbLayer(
          this._featureExtractService.getRnbFeatureCollectionForGeometries(
            features.map((feature) => feature.geometry),
          ),
        );
      };

      refreshLocalizedRnbs();
      setTimeout(() => {
        refreshLocalizedRnbs();
        this._parcelleMarkerService.updateLocalizedSiteMarkers(
          sites.filter((site) => site.emprise),
        );
      }, 1600);
    });

    effect(() => {
      const emprise = this._selectedLocalizedEmprise();
      const mapLoaded = this._mapLoaded();
      if (mapLoaded && emprise) {
        this._mapService.fitToGeometry(emprise);
      }
    });

    effect(() => {
      const interactive = this.interactive();
      const mapLoaded = this._mapLoaded();
      if (mapLoaded && interactive === false) {
        this._mapService.disableInteractions();
        this._mapService.clearCurrentSelection();
      } else if (mapLoaded) {
        this._mapService.enableInteractions();
      }
    });

    this._destroyRef.onDestroy(() => {
      this.mapCenter.set(this._mapService.lastCoordinates());
      this._clusterManager?.destroy();
      this._mapService.destroy();
    });
  }

  private _fitToPoints(features: { geometry: { coordinates: number[] } }[]): void {
    const bounds = new LngLatBounds();
    for (const feature of features) {
      const [lng, lat] = feature.geometry.coordinates;
      bounds.extend([lng, lat]);
    }
    this._mapService.map.fitBounds(bounds, { padding: 40, maxZoom: 12, duration: 0 });
  }

  public clearSelection(): void {
    this._mapService.clearCurrentSelection();
  }

  public isPartOfForm(): boolean {
    if (!this.selectedSiteId()) {
      return false;
    }

    return (
      this.parcellesForm().find(
        (parcelle) => parcelle === this.selectedParcelle()?.referenceCadastrale,
      ) !== undefined
    );
  }

  public addParcelle(): void {
    if (!this.selectedSiteId()) {
      return;
    }

    this._facade.addParcelle(this.selectedParcelle());
    this._mapService.clearCurrentSelection();
  }

  protected selectAdresse(adresse: AdresseGeoResponse): void {
    this._mapService.centerMap([adresse.x, adresse.y]);
    this.clearSearch();
  }

  protected onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && this.searchResults().length > 0) {
      event.preventDefault();
      const listbox = this._searchListbox()?.nativeElement as HTMLElement | undefined;
      listbox?.querySelector<HTMLElement>('.actee-listbox-item')?.focus();
    }
  }

  protected clearSearch(): void {
    this.searchQuery.set('');
  }
}
