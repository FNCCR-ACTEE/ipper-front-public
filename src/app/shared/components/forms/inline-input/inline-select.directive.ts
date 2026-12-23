import { Directive, ElementRef, inject, input } from '@angular/core';
import {
  PopoverDirective,
  PopoverOpenFocusElement,
} from '@shared/directives/popover.directive';

@Directive({
  selector: 'button[acteeInlineSelect]',
  host: {
    class: 'actee-inline-input actee-inline-select',
    type: 'button',
    'aria-haspopup': 'listbox',
    '[aria-expanded]': 'popover().isOpen()',
    // The listbox only exists in the DOM while the overlay is open.
    '[aria-controls]': '(popover().isOpen() && listboxId()) || null',
    '(click)': 'onClick($event)',
    '(keydown.arrowdown)': 'onArrow($event, "first")',
    '(keydown.arrowup)': 'onArrow($event, "last")',
  },
})
export class InlineSelectDirective {
  private readonly _elementRef = inject<ElementRef<HTMLButtonElement>>(ElementRef);

  readonly popover = input.required<PopoverDirective>({ alias: 'acteeInlineSelect' });
  readonly listboxId = input<string>();

  protected onClick(event: MouseEvent): void {
    event.preventDefault();
    this._toggle('current');
  }

  protected onArrow(event: Event, elementToFocus: PopoverOpenFocusElement): void {
    event.preventDefault();
    if (!this.popover().isOpen()) this._toggle(elementToFocus);
  }

  private _toggle(elementToFocus: PopoverOpenFocusElement): void {
    if (this._elementRef.nativeElement.disabled) return;

    const popover = this.popover();
    if (popover.isOpen()) {
      popover.close();
    } else {
      popover.open(elementToFocus);
    }
  }
}
