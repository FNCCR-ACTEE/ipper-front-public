import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SurfacePipe } from '@shared/pipes/surface.pipe';
import { UsageColorPipe, UsageIconPipe, UsagePipe } from '@shared/pipes/usage.pipe';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { EllipsisTooltipDirective } from '@shared/directives/ellipsis-tooltip.directive';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { SitesMapFacade } from '../sites-map/sites-map.facade';
import { MiniFiche, ScreenSize } from '../sites-map/sites-map.model';
import { computeMiniFichePosition } from '../sites-map/sites-map.utils';

const FALLBACK_POSITION = { x: 0, y: 0 };

@Component({
  selector: 'ipper-mini-fiche-site',
  imports: [
    ButtonDirective,
    IconComponent,
    IconEnergyComponent,
    SurfacePipe,
    UsageColorPipe,
    UsageIconPipe,
    UsagePipe,
    EllipsisTooltipDirective,
    TooltipDirective,
    BadgeComponent,
  ],
  templateUrl: './mini-fiche-site.component.html',
  styleUrl: './mini-fiche-site.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'close()',
  },
})
export class MiniFicheSiteComponent {
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _card = viewChild<ElementRef<HTMLElement>>('card');
  private readonly _cardSize = signal<ScreenSize | null>(null);

  private readonly _facade = inject(SitesMapFacade);

  protected readonly fiche = linkedSignal<MiniFiche | null, MiniFiche | null>({
    source: this._facade.selectedMiniFiche,
    computation: (next, previous) => next ?? previous?.value ?? null,
  });
  private readonly _anchor = this._facade.selectedAnchor;

  protected readonly isMeasured = computed(
    () => this._cardSize() !== null && this._anchor() !== null,
  );

  protected readonly position = computed(() => {
    const anchor = this._anchor();
    const size = this._cardSize();
    return anchor && size
      ? computeMiniFichePosition(anchor.rect, size, anchor.viewport)
      : FALLBACK_POSITION;
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const element = this._card()?.nativeElement;
      if (!element) {
        return;
      }
      const observer = new ResizeObserver(() =>
        this._cardSize.set({ width: element.offsetWidth, height: element.offsetHeight }),
      );
      observer.observe(element);
      onCleanup(() => observer.disconnect());
    });
  }

  protected close(): void {
    this._facade.closeMiniFiche();
  }

  protected openFull(): void {
    this._facade.openFull();
  }
}
