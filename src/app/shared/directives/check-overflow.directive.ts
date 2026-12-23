import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  signal,
} from '@angular/core';

/**
 * Directive qui détecte si le contenu de l'élément hôte dépasse sa largeur visible.
 * Expose un signal `isOverflowing` utilisable pour conditionner l'affichage du tooltip.
 *
 * @example
 * ```html
 * <div
 *   ipperCheckOverflow
 *   #overflow="ipperCheckOverflow"
 *   [acteeTooltip]="fullText"
 *   [acteeTooltipDisabled]="!overflow.isOverflowing()"
 * >
 *   <span>{{ truncatedText }}</span>
 * </div>
 * ```
 */
@Directive({
  selector: '[ipperCheckOverflow]',
  exportAs: 'ipperCheckOverflow',
  host: {
    '(mouseenter)': 'checkOverflow()',
    '(focusin)': 'checkOverflow()',
  },
})
export class CheckOverflowDirective {
  private readonly el = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly destroyRef = inject(DestroyRef);

  private readonly _isOverflowing = signal(false);
  readonly isOverflowing = this._isOverflowing.asReadonly();

  constructor() {
    afterNextRender({
      read: () => {
        this.checkOverflow();

        const observer = new ResizeObserver(() => this.checkOverflow());
        observer.observe(this.el);
        this.destroyRef.onDestroy(() => observer.disconnect());
      },
    });
  }

  protected checkOverflow(): void {
    this._isOverflowing.set(this.hasOverflow(this.el));
  }

  private hasOverflow(el: HTMLElement): boolean {
    if (el.scrollWidth > el.clientWidth) {
      return true;
    }

    for (const child of el.children) {
      if (child instanceof HTMLElement && this.hasOverflow(child)) {
        return true;
      }
    }

    return false;
  }
}
