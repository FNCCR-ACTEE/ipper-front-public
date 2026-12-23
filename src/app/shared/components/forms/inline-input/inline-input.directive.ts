import {
  afterRenderEffect,
  computed,
  Directive,
  ElementRef,
  inject,
  output,
  signal,
} from '@angular/core';

const KEYS_KEEPING_STATE = ['Enter', 'Escape', 'Tab', 'Shift', 'Control', 'Alt', 'Meta'];

@Directive({
  selector: 'input[acteeInlineInput]',
  exportAs: 'acteeInlineInput',
  host: {
    class: 'actee-inline-input',
    '[class.actee-inline-input--committed]': 'isCommitted()',
    '[attr.spellcheck]': 'spellcheck()',
    '(keydown)': 'onKeydown($event)',
    '(input)': 'edit()',
    '(pointerdown)': 'edit()',
    '(focus)': 'edit()',
  },
})
export class InlineInputDirective {
  private readonly _elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);

  readonly committed = output<KeyboardEvent>();
  readonly cancelled = output<KeyboardEvent>();

  protected readonly isCommitted = signal(false);
  protected readonly spellcheck = computed(() => (this.isCommitted() ? false : null));

  constructor() {
    afterRenderEffect({
      write: () => {
        if (!this.isCommitted()) return;
        const input = this._elementRef.nativeElement;
        // A keyboard focus selects the whole text: collapse it, null for the types without selection (number, email).
        if (input.selectionStart !== null)
          input.setSelectionRange(input.value.length, input.value.length);
      },
    });
  }

  protected onKeydown(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    const { key, isComposing } = keyboardEvent;
    // During an IME composition, Enter and Escape act on the composed text, not on the field.
    if (isComposing || this._elementRef.nativeElement.readOnly) return;

    if (key === 'Enter') {
      this.isCommitted.set(true);
      this.committed.emit(keyboardEvent);
    } else if (key === 'Escape') {
      this.isCommitted.set(true);
      this.cancelled.emit(keyboardEvent);
    } else if (!KEYS_KEEPING_STATE.includes(key)) {
      this.edit();
    }
  }

  edit(): void {
    this.isCommitted.set(false);
  }
}
