import {
  afterNextRender,
  afterRenderEffect,
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';

export type InputState = 'default' | 'error';

@Directive({
  selector: '[acteeInputState]',
})
export class InputStateDirective {
  readonly value = model<InputState>('default', {
    alias: 'state',
  });

  readonly isDisabled = signal(false);
  readonly stateClass = computed(() => {
    return this.isDisabled()
      ? 'actee-input--disabled'
      : this.value() === 'error'
        ? 'actee-input--error'
        : '';
  });
}

@Directive({
  selector: 'actee-input[maxlength], actee-textarea-input[maxlength], [acteeMaxLength]',
})
export class InputMaxLengthDirective {
  private readonly _el = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly maxLength = input.required<string | number>({ alias: 'maxlength' });

  constructor() {
    afterNextRender({
      write: () => {
        const value = Number(this.maxLength());
        if (isNaN(value)) {
          console.warn(
            `[InputMaxLengthDirective] Invalid maxlength value: "${this.maxLength()}". Expected a number.`,
          );
          return;
        }
        const inputElement = this._el.nativeElement.querySelector('input, textarea');
        if (inputElement) {
          inputElement.setAttribute('maxlength', String(value));
        }
      },
    });
  }
}

@Directive({
  selector: 'actee-input[minlength], actee-textarea-input[minlength], [acteeMinLength]',
})
export class InputMinLengthDirective {
  private readonly _el = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly minLength = input.required<string | number>({ alias: 'minlength' });

  constructor() {
    afterNextRender({
      write: () => {
        const value = Number(this.minLength());
        if (isNaN(value)) {
          console.warn(
            `[InputMinLengthDirective] Invalid minlength value: "${this.minLength()}". Expected a number.`,
          );
          return;
        }
        const inputElement = this._el.nativeElement.querySelector('input, textarea');
        if (inputElement) {
          inputElement.setAttribute('minlength', String(value));
        }
      },
    });
  }
}

@Directive({
  selector: '[acteeEmptyFormValueTemplate], actee-empty-form-value-template',
})
export class EmptyFormValueTemplateDirective {}

@Directive({
  selector: '[acteeReadonlyFormValueTemplate], actee-readonly-form-value-template',
})
export class ReadonlyFormValueTemplateDirective {}

/** Keys that always pass through character filtering: they move focus/selection or edit without inserting a character. */
const NON_INSERTING_KEYS = new Set([
  'Backspace',
  'Delete',
  'Tab',
  'Enter',
  'Escape',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
]);

/** Whether a keydown event would insert a literal character, as opposed to a shortcut or a named key. */
function insertsCharacter(event: KeyboardEvent): boolean {
  // Named keys ('Shift', 'F5', 'Dead'…) insert nothing, so there is nothing to filter.
  return (
    !event.ctrlKey &&
    !event.metaKey &&
    !NON_INSERTING_KEYS.has(event.key) &&
    event.key.length === 1
  );
}

/**
 * `g` and `y` make `test()` stateful through `lastIndex`, which would make every other character
 * pass. Strip them so a consumer cannot accidentally break the filtering.
 */
function toStatelessMatcher(pattern: RegExp): RegExp {
  const flags = pattern.flags.replace(/[gy]/g, '');
  return flags === pattern.flags ? pattern : new RegExp(pattern.source, flags);
}

const VALID_NUMBER_PATTERN = /^\d*[.,]?\d*$/;

function resolveInput(host: HTMLElement): HTMLInputElement | null {
  return host instanceof HTMLInputElement ? host : host.querySelector('input');
}

@Directive({
  selector: '[acteeInputType]',
})
export class TypeInputDirective {
  private readonly _el = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly type = input<string>('text');
  /**
   * Same as `type`, for a native `<input>` host: `<input acteeInputType="number">`. A static `type="number"` would
   * also reach the native element, which drops a decimal-comma value (`"48,5"`) before the directive switches it
   * to text.
   */
  readonly acteeInputType = input<string>('');

  constructor() {
    afterRenderEffect((onCleanup) => {
      const currentType = this.acteeInputType() || this.type();
      const isNumeric = currentType === 'number';
      const inputElement = resolveInput(this._el.nativeElement);
      if (!inputElement) return;

      inputElement.type = isNumeric ? 'text' : currentType;
      if (isNumeric) inputElement.inputMode = 'decimal';

      if (!isNumeric) return;

      const handleKeyDown = (e: KeyboardEvent): void =>
        this._onNumericKeyDown(e, inputElement);
      const handlePaste = (e: ClipboardEvent): void =>
        this._onNumericPaste(e, inputElement);
      inputElement.addEventListener('keydown', handleKeyDown);
      inputElement.addEventListener('paste', handlePaste);

      onCleanup(() => {
        inputElement.removeEventListener('keydown', handleKeyDown);
        inputElement.removeEventListener('paste', handlePaste);
      });
    });
  }

  /**
   * Digits pass, plus a single `.` or `,` decimal separator. A sibling `[acteeAllowedPattern]`, if
   * any, narrows this further through its own independent `keydown` listener — e.g. digits only,
   * for a year field that must reject any separator.
   */
  private _onNumericKeyDown(event: KeyboardEvent, input: HTMLInputElement): void {
    if (!insertsCharacter(event)) return;

    if (event.key >= '0' && event.key <= '9') return;

    if (
      (event.key === '.' || event.key === ',') &&
      !input.value.includes('.') &&
      !input.value.includes(',')
    )
      return;

    event.preventDefault();
  }

  /** Same digit + single-separator rule as {@link _onNumericKeyDown}, applied to pasted text. */
  private _onNumericPaste(event: ClipboardEvent, input: HTMLInputElement): void {
    event.preventDefault();
    const pastedText = event.clipboardData?.getData('text') ?? '';
    const cleanedText = pastedText.replace(/[^0-9.,]/g, '');
    if (!cleanedText) return;

    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    const candidateValue =
      input.value.slice(0, start) + cleanedText + input.value.slice(end);
    if (!VALID_NUMBER_PATTERN.test(candidateValue)) return;

    input.value = candidateValue;
    const cursorPos = start + cleanedText.length;
    input.setSelectionRange(cursorPos, cursorPos);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

@Directive({
  selector: '[acteeAllowedPattern]',
})
export class AllowedPatternDirective {
  private readonly _el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _characterMatcher = computed(() => {
    const pattern = this.pattern();
    return pattern ? toStatelessMatcher(pattern) : undefined;
  });

  /**
   * Restricts what the user can type to the characters matching this pattern. The pattern is
   * tested against a single character at a time, so it should be a character class such as
   * `/[0-9/: ]/`. Leave unset to accept everything (the default). Paste is left alone — the
   * browser's default behaviour applies, unfiltered.
   *
   * Combines with a sibling `[acteeInputType]` set to `type="number"`: a character then has to
   * satisfy both filters, each directive listening for `keydown` independently.
   */
  readonly pattern = input<RegExp | undefined>(undefined, {
    alias: 'acteeAllowedPattern',
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const pattern = this._characterMatcher();
      const inputElement = resolveInput(this._el.nativeElement);
      if (!inputElement || !pattern) return;

      const handleKeyDown = (event: KeyboardEvent): void => {
        if (insertsCharacter(event) && !pattern.test(event.key)) event.preventDefault();
      };
      inputElement.addEventListener('keydown', handleKeyDown);

      onCleanup(() => {
        inputElement.removeEventListener('keydown', handleKeyDown);
      });
    });
  }
}
