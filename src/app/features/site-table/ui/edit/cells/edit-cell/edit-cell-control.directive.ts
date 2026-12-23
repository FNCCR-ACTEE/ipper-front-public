import {
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  InjectionToken,
} from '@angular/core';
import type { EditCellComponent } from './edit-cell.component';

export const EDIT_CELL = new InjectionToken<EditCellComponent>('EDIT_CELL');

@Directive({
  selector: '[ipperEditCellControl]',
  host: {
    '[attr.aria-invalid]': 'cell.showError() || null',
    '[attr.aria-describedby]': 'describedBy()',
  },
})
export class EditCellControlDirective {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly cell = inject(EDIT_CELL);
  protected readonly describedBy = computed(() => {
    const bubble = this.cell.bubble();
    return bubble?.isOpen() ? bubble.id : null;
  });

  constructor() {
    effect((onCleanup) => {
      const bubble = this.cell.bubble();
      if (bubble) {
        onCleanup(bubble.registerAnchor(this._elementRef));
      }
    });
  }

  focus(): void {
    const host = this._elementRef.nativeElement;
    const nested = host.querySelector('button, input, [tabindex]');
    const target = host.matches('button, input, [tabindex]')
      ? host
      : nested instanceof HTMLElement
        ? nested
        : null;
    (target ?? host).focus();
  }
}
