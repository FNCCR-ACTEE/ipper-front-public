import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { ElementPosition } from '@shared/services/actee-positionning.service';
import { TooltipDirective } from '@shared/directives/tooltip.directive';

/**
 * Crop epsilon, sub-pixel. Browsers catch overflow at really small sub-pixels values.
 */
const CROP_EPSILON = 0.05;

@Directive({
  selector: '[acteeEllipsisTooltip]',
  host: {
    '[attr.tabindex]': 'hostTabIndex()',
    '(mouseenter)': 'measure()',
    '(focus)': 'measure()',
    '[style.overflow-x]': '"clip"',
    '[style.text-overflow]': '"ellipsis"',
    '[style.white-space]': '"nowrap"',
  },
  hostDirectives: [
    {
      directive: TooltipDirective,
      inputs: [
        'acteeTooltip:acteeEllipsisTooltip',
        'acteeTooltipTitle:acteeEllipsisTooltipTitle',
        'acteeTooltipPositioning:acteeEllipsisTooltipPositioning',
      ],
    },
  ],
})
export class EllipsisTooltipDirective {
  private readonly _tooltipRef = inject(TooltipDirective);
  private readonly _document = inject(DOCUMENT);
  private readonly _nativeElement = inject(ElementRef).nativeElement as HTMLElement;
  private readonly _innerText = signal('');
  private readonly _contentWidth = signal(0);
  private readonly _availableWidth = signal(0);
  private readonly _baseTabindex = this._nativeElement.tabIndex;

  /**
   * Content of the target, to be displayed in the tooltip when text is truncated.
   */
  readonly content = input('', { alias: 'acteeEllipsisTooltip' });

  /**
   * Optional title displayed above the tooltip content.
   */
  readonly title = input<string | undefined>(undefined, {
    alias: 'acteeEllipsisTooltipTitle',
  });

  /**
   * Preferred positioning of the tooltip relative to the host element.
   */
  readonly positioning = input<ElementPosition | undefined>(undefined, {
    alias: 'acteeEllipsisTooltipPositioning',
  });

  /**
   * Disabled state of the tooltip (only show the tooltip if text is truncated).
   */
  readonly disabled = computed(() => !this.isContentCropped());

  /**
   * Native tabindex attribute of the element.
   */
  readonly tabindex = input<number, unknown>(undefined, { transform: numberAttribute });

  /**
   * Computed tab index.
   *
   * Any element with a tooltip should always be focusable. We compute tabindex automatically so that the element is set as focusable (if it wasn't already) when the tooltip should show.
   */
  protected readonly hostTabIndex = computed(() => {
    return typeof this.tabindex() === 'number'
      ? this.tabindex()
      : this.isContentCropped()
        ? 0
        : this._baseTabindex;
  });

  /**
   * Computed content based on input > content.
   *
   * This is what is actually projected inside of the tooltip directive.
   */
  protected readonly computedContent = computed(() =>
    this.content() !== '' ? this.content() : this._innerText(),
  );

  /**
   * Set to `true` iff the content of the host element does not fit in its content box, which is exactly when the browser paints an ellipsis.
   */
  protected readonly isContentCropped = computed(
    () => this._contentWidth() - this._availableWidth() > CROP_EPSILON,
  );

  /**
   * Measurements are made once after render, to decide whether the element is focusable, then again on hover and
   * focus, right before the tooltip may show. No observer is involved: lists and tables can hold hundreds of these.
   */
  constructor() {
    afterNextRender(() => this.measure());

    /**
     * Effect used to update disabled state of the tooltip based on size and content of tooltip based on this content.
     */
    effect(() => {
      this._tooltipRef.disabled.set(!this.isContentCropped());
      this._tooltipRef.content.set(this.computedContent());
    });
  }

  /**
   * Measure the content size, its available width, using border box (overflow is dependant on padding).
   */
  protected measure(): void {
    const element = this._nativeElement;
    const style = getComputedStyle(element);
    const horizontalSpacing =
      parseFloat(style.borderLeftWidth) +
      parseFloat(style.borderRightWidth) +
      parseFloat(style.paddingLeft) +
      parseFloat(style.paddingRight);

    //Rects are affected by ancestor transforms (e.g. a modal opening with a `scale()` animation) while computed
    //paddings and borders are not, so the latter are scaled to compare both sides in the same unit.
    const rect = element.getBoundingClientRect();
    const scale = element.offsetWidth ? rect.width / element.offsetWidth : 1;

    const range = this._document.createRange();
    range.selectNodeContents(element);
    const textWidth = range.getBoundingClientRect().width;

    this._innerText.set(element.innerText);
    this._contentWidth.set(textWidth);
    this._availableWidth.set(rect.width - horizontalSpacing * scale);
  }
}
