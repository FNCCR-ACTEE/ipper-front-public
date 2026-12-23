import {
  afterRenderEffect,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';

const DEFAULT_THRESHOLD = 120;

/**
 * Directive that emits an event when the host element becomes visible in the viewport.
 * Uses IntersectionObserver to detect when the user scrolls near the sentinel element.
 *
 * Place this directive on a sentinel element at the bottom of a scrollable list.
 * When the sentinel enters the viewport (+ rootMargin threshold), `loadMore` is emitted.
 * The directive auto-resets its loading lock whenever `loadResult` changes, allowing subsequent loads.
 *
 * @example
 * ```html
 * <div acteeInfiniteScroll [loadResult]="items()" (loadMore)="onLoadMore()"></div>
 * ```
 */
@Directive({
  selector: '[acteeInfiniteScroll]',
})
export class InfiniteScrollDirective {
  /** The current loaded data. When this value changes, the loading lock is reset, allowing subsequent loads. */
  readonly loadResult = input.required<unknown[]>();

  /** Pixel margin added around the root to trigger loading before the sentinel is fully visible. */
  readonly threshold = input(DEFAULT_THRESHOLD);

  /** Whether infinite scroll is disabled (e.g. when a paginator is used instead). */
  readonly disabled = input(false);

  /** Emitted when the sentinel enters the viewport and loading is not already in progress. */
  readonly loadMore = output<void>();

  private readonly _isLoading = signal(false);

  private readonly _elementRef = inject(ElementRef);

  constructor() {
    // Reset loading flag when loadResult changes (enables subsequent scroll loads)
    effect(() => {
      this.loadResult();
      untracked(() => this._isLoading.set(false));
    });

    // Set up IntersectionObserver on the host element
    afterRenderEffect((onCleanup) => {
      const sentinel = this._elementRef.nativeElement;
      if (!sentinel || this.disabled()) return;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && !this._isLoading()) {
            this._isLoading.set(true);
            this.loadMore.emit();
          }
        },
        { rootMargin: `${this.threshold()}px` },
      );

      observer.observe(sentinel);
      onCleanup(() => observer.disconnect());
    });
  }
}
