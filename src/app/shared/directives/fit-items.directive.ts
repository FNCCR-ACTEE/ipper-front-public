import {
  afterNextRender,
  afterRenderEffect,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  signal,
} from '@angular/core';

/**
 * Calcule combien d'items tiennent sur une ligne dans `containerWidth`.
 * Si tous les items tiennent, ils sont tous visibles ; sinon la largeur du
 * badge « +x » (`moreWidth`) est réservée en fin de ligne. Au moins un item est
 * toujours visible quand la liste n'est pas vide.
 */
export function computeVisibleCount(
  containerWidth: number,
  itemWidths: readonly number[],
  moreWidth: number,
  gap: number,
): number {
  if (itemWidths.length === 0) {
    return 0;
  }

  const totalWidth =
    itemWidths.reduce((sum, width) => sum + width, 0) + gap * (itemWidths.length - 1);
  if (totalWidth <= containerWidth) {
    return itemWidths.length;
  }

  let usedWidth = 0;
  let count = 0;
  for (const width of itemWidths) {
    const nextWidth = usedWidth + width + gap;
    if (nextWidth + moreWidth > containerWidth) {
      break;
    }
    usedWidth = nextWidth;
    count++;
  }

  return Math.max(1, count);
}

@Directive({ selector: '[ipperFitItem]' })
export class FitItemDirective {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
}

@Directive({ selector: '[ipperFitItemsMore]' })
export class FitItemsMoreDirective {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
}

/**
 * Mesure la largeur disponible de l'élément hôte et expose le nombre d'items
 * `ipperFitItem` qui tiennent sur une ligne, le reste étant résumé par le badge
 * `ipperFitItemsMore`. Les items masqués doivent rester mesurables : `position: absolute`
 * avec `opacity: 0` (masquage visuel, conservé dans l'arbre d'accessibilité) ou
 * `visibility: hidden`, jamais `display: none`.
 *
 * @example
 * ```html
 * <ul ipperFitItems #fit="ipperFitItems">
 *   @for (item of items(); track item) {
 *     <li ipperFitItem [class.hidden]="$index >= fit.visibleCount()">{{ item }}</li>
 *   }
 *   <li ipperFitItemsMore [class.hidden]="fit.hiddenCount() === 0">+{{ fit.hiddenCount() }}</li>
 * </ul>
 * ```
 */
@Directive({
  selector: '[ipperFitItems]',
  exportAs: 'ipperFitItems',
})
export class FitItemsDirective {
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _destroyRef = inject(DestroyRef);

  private readonly _items = contentChildren(FitItemDirective, { descendants: true });
  private readonly _more = contentChild(FitItemsMoreDirective, { descendants: true });
  private readonly _resizeVersion = signal(0);
  private readonly _measuredCount = signal<number | null>(null);

  readonly visibleCount = computed(() => this._measuredCount() ?? this._items().length);
  readonly hiddenCount = computed(() =>
    Math.max(0, this._items().length - this.visibleCount()),
  );

  constructor() {
    afterNextRender({
      read: () => {
        const observer = new ResizeObserver(() =>
          this._resizeVersion.update((version) => version + 1),
        );
        observer.observe(this._host);
        this._destroyRef.onDestroy(() => observer.disconnect());
      },
    });

    afterRenderEffect({
      earlyRead: () => this._measure(),
      write: (count) => this._measuredCount.set(count()),
    });
  }

  private _measure(): number {
    this._resizeVersion();
    this._measuredCount();

    const itemWidths = this._items().map(
      (item) => item.element.nativeElement.offsetWidth,
    );
    const moreWidth = this._more()?.element.nativeElement.offsetWidth ?? 0;
    const gap = parseFloat(getComputedStyle(this._host).columnGap) || 0;

    return computeVisibleCount(this._host.clientWidth, itemWidths, moreWidth, gap);
  }
}
