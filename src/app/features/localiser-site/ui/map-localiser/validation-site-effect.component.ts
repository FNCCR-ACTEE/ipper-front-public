import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { center } from '@turf/turf';
import { MultiPolygon } from 'geojson';
import { LocaliserSiteFacade } from '@features/localiser-site/localiser-site.facade';
import { DefinitionParcelleMap } from './map-localiser.map';

const FULL_ANIMATION_DURATION = 1600;
const FADE_DURATION = 300;

@Component({
  selector: 'ipper-validation-site-effect',
  templateUrl: './validation-site-effect.component.html',
  styleUrl: './validation-site-effect.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ValidationSiteEffectComponent {
  private readonly _facade = inject(LocaliserSiteFacade);
  private readonly _mapService = inject(DefinitionParcelleMap);
  private readonly _destroyRef = inject(DestroyRef);
  private _animTimeouts: ReturnType<typeof setTimeout>[] = [];
  private _trackedEmprise: MultiPolygon | null = null;
  private readonly _onMapMove = (): void => {
    if (this._trackedEmprise) {
      this._updateOffset(this._trackedEmprise);
    }
  };

  protected readonly showAnim = signal(false);
  protected readonly animFading = signal(false);
  protected readonly offset = signal<{ x: number; y: number } | null>(null);

  constructor() {
    effect(
      () => {
        const siteId = this._facade.justValidatedSiteId();
        if (!siteId) {
          return;
        }

        const site = this._facade
          .localizedSites()
          .find((candidate) => candidate.id === siteId);
        if (!site?.emprise) {
          return;
        }

        this._attachPositionTracking(site.emprise);
        this._triggerAnimation();
      },
      { allowSignalWrites: true },
    );

    this._destroyRef.onDestroy(() => {
      this._detachPositionTracking();
      this._animTimeouts.forEach(clearTimeout);
    });
  }

  private _attachPositionTracking(emprise: MultiPolygon): void {
    this._detachPositionTracking();
    this._trackedEmprise = emprise;
    this._updateOffset(emprise);
    this._mapService.map?.on('move', this._onMapMove);
  }

  private _detachPositionTracking(): void {
    this._mapService.map?.off('move', this._onMapMove);
    this._trackedEmprise = null;
  }

  private _updateOffset(emprise: MultiPolygon): void {
    const map = this._mapService.map;
    if (!map) {
      return;
    }

    const centerPoint = center(emprise);
    const { x, y } = map.project(centerPoint.geometry.coordinates as [number, number]);
    this.offset.set({ x, y });
  }

  private _triggerAnimation(): void {
    this._animTimeouts.forEach(clearTimeout);
    this._animTimeouts = [];

    this.showAnim.set(true);
    this.animFading.set(false);

    this._animTimeouts.push(
      setTimeout(() => {
        this.animFading.set(true);
        this._animTimeouts.push(
          setTimeout(() => {
            this.showAnim.set(false);
            this.animFading.set(false);
            this.offset.set(null);
            this._detachPositionTracking();
            this._facade.clearJustValidated();
          }, FADE_DURATION),
        );
      }, FULL_ANIMATION_DURATION),
    );
  }
}
