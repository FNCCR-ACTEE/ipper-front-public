import { _IdGenerator } from '@angular/cdk/a11y';
import {
  CdkConnectedOverlay,
  ConnectedOverlayPositionChange,
  ConnectedPosition,
  FlexibleConnectedPositionStrategy,
  OverlayModule,
} from '@angular/cdk/overlay';
import { ScrollDispatcher } from '@angular/cdk/scrolling';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { map, of, switchMap, timer } from 'rxjs';
import { PopoverDirective } from '@shared/directives/popover.directive';

export type AnchoredPopoverPosition = 'above' | 'below';

const ABOVE: ConnectedPosition = {
  originX: 'start',
  originY: 'top',
  overlayX: 'start',
  overlayY: 'bottom',
  offsetY: -8,
};
const BELOW: ConnectedPosition = {
  originX: 'start',
  originY: 'bottom',
  overlayX: 'start',
  overlayY: 'top',
  offsetY: 8,
};

@Component({
  selector: 'actee-anchored-popover',
  exportAs: 'acteeAnchoredPopover',
  imports: [OverlayModule, PopoverDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './anchored-popover.component.html',
  styleUrl: './anchored-popover.component.less',
})
export class AnchoredPopoverComponent {
  private readonly _scrollDispatcher = inject(ScrollDispatcher);
  private readonly _connectedOverlay = viewChild(CdkConnectedOverlay);
  private readonly _anchor = signal<ElementRef<HTMLElement> | null>(null);
  private readonly _destroyed = signal(false);
  private readonly _request = computed(() => ({
    open: this.open(),
    delay: this.openDelay(),
  }));
  private readonly _delayedOpen = toSignal(
    toObservable(this._request).pipe(
      switchMap(({ open, delay }) =>
        open && delay > 0 ? timer(delay).pipe(map(() => true)) : of(open),
      ),
    ),
    { initialValue: false },
  );

  readonly open = input(false, { transform: booleanAttribute });
  readonly openDelay = input(0, { transform: numberAttribute });
  readonly position = input<AnchoredPopoverPosition>('above');
  readonly panelClass = input<string | string[]>([]);

  readonly id = inject(_IdGenerator).getId('actee-anchored-popover-');
  readonly anchor = this._anchor.asReadonly();
  readonly isOpen = computed(
    () => !this._destroyed() && this._delayedOpen() && !!this._anchor(),
  );

  protected readonly clipped = signal(false);
  protected readonly positions = computed(() =>
    this.position() === 'below' ? [BELOW, ABOVE] : [ABOVE, BELOW],
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this._destroyed.set(true));
  }

  registerAnchor(anchor: ElementRef<HTMLElement>): () => void {
    const current = untracked(this._anchor);
    if (
      (typeof ngDevMode === 'undefined' || ngDevMode) &&
      current &&
      current !== anchor
    ) {
      console.warn(
        '[actee-anchored-popover] Only one anchor per popover is supported: the previous one is replaced.',
      );
    }
    this._anchor.set(anchor);

    return () => {
      if (untracked(this._anchor) === anchor) this._anchor.set(null);
    };
  }

  protected onAttach(): void {
    // Without scrollable containers, the CDK never reports the anchor as clipped.
    const anchor = this._anchor();
    const strategy = this._connectedOverlay()?.overlayRef?.getConfig().positionStrategy;
    if (anchor && strategy instanceof FlexibleConnectedPositionStrategy) {
      strategy.withScrollableContainers(
        this._scrollDispatcher.getAncestorScrollContainers(anchor),
      );
    }
  }

  protected onPositionChange({
    scrollableViewProperties,
  }: ConnectedOverlayPositionChange): void {
    const { isOriginClipped, isOriginOutsideView } = scrollableViewProperties;
    this.clipped.set(isOriginClipped || isOriginOutsideView);
  }
}
