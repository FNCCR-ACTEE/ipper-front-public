import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { UsageColorPipe, UsageIconPipe } from '@shared/pipes/usage.pipe';
import { MiniFicheSiteComponent } from '../mini-fiche-site/mini-fiche-site.component';
import { SitesMapFacade } from './sites-map.facade';

@Component({
  selector: 'ipper-sites-map',
  imports: [
    IconComponent,
    BadgeComponent,
    UsageColorPipe,
    UsageIconPipe,
    MiniFicheSiteComponent,
    ButtonDirective,
  ],
  templateUrl: './sites-map.component.html',
  styleUrl: './sites-map.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SitesMapComponent {
  private readonly _facade = inject(SitesMapFacade);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _mapHost = viewChild.required<ElementRef<HTMLElement>>('mapHost');

  protected readonly scale = this._facade.scale;
  protected readonly hoveredSiteLabel = this._facade.hoveredSiteLabel;
  protected readonly selectedMiniFiche = this._facade.selectedMiniFiche;

  constructor() {
    afterNextRender(() => this._facade.attach(this._mapHost().nativeElement));
    this._destroyRef.onDestroy(() => this._facade.detach());
  }

  protected zoomIn(): void {
    this._facade.zoomIn();
  }

  protected zoomOut(): void {
    this._facade.zoomOut();
  }

  protected togglePitch(): void {
    this._facade.togglePitch();
  }
}
