import { computed, effect, inject, Injectable, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { FeatureCollection, Point } from 'geojson';
import { SitePointProperties } from '@domains/carto/carto.models';
import { SiteStore } from '@domains/sites/sites.store';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import { SitesMapRenderer } from './sites-map.renderer';
import { SitesMapStore } from './sites-map.store';
import { HoveredSiteLabel } from './sites-map.model';

@Injectable()
export class SitesMapFacade {
  private readonly _renderer = inject(SitesMapRenderer);
  private readonly _store = inject(SitesMapStore);
  private readonly _siteStore = inject(SiteStore);
  private readonly _headerFacade = inject(SiteHeaderFacade);
  private readonly _router = inject(Router);

  private _framedOpId: string | null = null;
  private _previousSelectedSiteId: string | null = null;

  readonly scale = this._renderer.scale;
  readonly selectedMiniFiche = this._store.selectedMiniFiche;
  readonly selectedAnchor = this._renderer.selectedAnchor;

  readonly hoveredSiteLabel = computed<HoveredSiteLabel | null>(() => {
    const hovered = this._renderer.hoveredSite();
    const site = hovered ? this._siteStore.entityMap()[hovered.id] : null;
    if (!hovered || !site) {
      return null;
    }
    return {
      nom: site.nom,
      usagePrincipal: site.usagePrincipal,
      x: hovered.point.x,
      y: hovered.point.y,
    };
  });

  private readonly _showsNotLocatedSites = computed(
    () => this._headerFacade.selectedFilter() === 'not-located',
  );

  private readonly _visibleSiteIds = computed(() =>
    this._headerFacade.displayedSiteIds().filter((siteId) => this._matchesView(siteId)),
  );

  private readonly _visiblePoints = computed<
    FeatureCollection<Point, SitePointProperties>
  >(() => {
    const filteredSiteIds = this._headerFacade.isNarrowed()
      ? new Set(this._headerFacade.displayedSiteIds())
      : null;

    return {
      type: 'FeatureCollection',
      features: this._renderer.sitesPoints().features.filter(({ properties }) => {
        const siteId = properties.id;
        return (
          this._matchesView(siteId) && (!filteredSiteIds || filteredSiteIds.has(siteId))
        );
      }),
    };
  });

  constructor() {
    effect(() => {
      const opId = this._store.opId();
      const bounds = this._store.centerBounds();
      if (!this._renderer.isLoaded() || !bounds || opId === this._framedOpId) {
        return;
      }
      this._framedOpId = opId;
      untracked(() => this._renderer.recenter(bounds));
    });

    effect(() => {
      const nextSiteId = this._siteStore.selectedSiteId() ?? null;
      const previousSiteId = this._previousSelectedSiteId;
      this._previousSelectedSiteId = nextSiteId;
      untracked(() => this._renderer.setSelectedFeature(previousSiteId, nextSiteId));
    });

    effect(() => {
      const visibleSiteIds = this._visibleSiteIds();
      if (!this._renderer.isLoaded()) {
        return;
      }
      untracked(() => this._renderer.setVisibleSiteIds(visibleSiteIds, true));
    });

    effect(() => {
      const points = this._visiblePoints();
      if (!this._renderer.isLoaded()) {
        return;
      }
      untracked(() => this._renderer.updateSitesPoints(points));
    });

    effect(() => {
      this._headerFacade.isNarrowed();
      const filteredSiteIds = this._headerFacade.displayedSiteIds();
      untracked(() => {
        const selectedId = this._siteStore.selectedSiteId();
        if (selectedId && !filteredSiteIds.includes(selectedId)) {
          this._siteStore.setSelectedSiteId(undefined);
        }
      });
    });
  }

  attach(host: HTMLElement): void {
    this._renderer.attach(host);
  }

  detach(): void {
    this._renderer.detach();
  }

  zoomIn(): void {
    this._renderer.zoomIn();
  }

  zoomOut(): void {
    this._renderer.zoomOut();
  }

  togglePitch(): void {
    this._renderer.togglePitch();
  }

  closeMiniFiche(): void {
    this._siteStore.setSelectedSiteId(undefined);
  }

  openFull(): void {
    const site = this._store.selectedSite();
    if (!site) {
      return;
    }
    const url = this._router.serializeUrl(
      this._router.createUrlTree(['app', site.opId, 'sites', site.id, 'identite']),
    );
    window.open(url, '_blank');
  }

  private _matchesView(siteId: string): boolean {
    const site = this._siteStore.entityMap()[siteId];
    if (!site) {
      return false;
    }
    return this._showsNotLocatedSites() ? site.estNonLocalise : !site.estNonLocalise;
  }
}
