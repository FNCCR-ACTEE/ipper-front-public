import {
  afterEveryRender,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  Renderer2,
} from '@angular/core';
import { AnchoredPopoverComponent } from '@shared/components/anchored-popover/anchored-popover.component';

const FOCUSABLE_CONTROL = 'input, textarea, select, button';

@Directive({
  selector: '[acteePopoverAnchor]',
})
export class AnchoredPopoverAnchorDirective {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _renderer = inject(Renderer2);

  readonly popover = input.required<AnchoredPopoverComponent>({
    alias: 'acteePopoverAnchor',
  });

  private _describedById: string | null = null;
  private _describedElement: HTMLElement | null = null;

  constructor() {
    effect((onCleanup) => {
      onCleanup(this.popover().registerAnchor(this._elementRef));
    });

    // After every render: a consumer binding on aria-describedby may have rewritten the attribute.
    afterEveryRender({
      write: () => {
        const popover = this.popover();
        const expectedId =
          popover.isOpen() && popover.anchor() === this._elementRef ? popover.id : null;
        if (!expectedId && !this._describedById) return;
        this._syncDescribedBy(expectedId);
      },
    });

    inject(DestroyRef).onDestroy(() => this._syncDescribedBy(null));
  }

  private _syncDescribedBy(expectedId: string | null): void {
    const target = expectedId ? this._getDescribedElement() : this._describedElement;
    if (this._describedElement && this._describedElement !== target) {
      this._setDescribedBy(this._describedElement, null);
    }
    if (target) this._setDescribedBy(target, expectedId);

    this._describedById = expectedId;
    this._describedElement = expectedId ? target : null;
  }

  private _getDescribedElement(): HTMLElement {
    const host = this._elementRef.nativeElement;
    if (host.matches(FOCUSABLE_CONTROL)) return host;
    return host.querySelector<HTMLElement>(FOCUSABLE_CONTROL) ?? host;
  }

  private _setDescribedBy(element: HTMLElement, expectedId: string | null): void {
    const current = element.getAttribute('aria-describedby') ?? '';
    const consumerIds = current
      .split(' ')
      .filter((id) => id && id !== this._describedById && id !== expectedId);
    const value = (expectedId ? [...consumerIds, expectedId] : consumerIds).join(' ');

    if (value === current) return;
    if (value) {
      this._renderer.setAttribute(element, 'aria-describedby', value);
    } else {
      this._renderer.removeAttribute(element, 'aria-describedby');
    }
  }
}
