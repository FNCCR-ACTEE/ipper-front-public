import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { FormValueControl } from '@angular/forms/signals';
import {
  EmptyFormValueTemplateDirective,
  InputStateDirective,
} from '@shared/components/forms/directives/input.directives';

@Component({
  selector: 'actee-textarea-input',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: InputStateDirective,
      inputs: ['state'],
      outputs: ['stateChange'],
    },
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TextareaInputComponent),
      multi: true,
    },
  ],
  templateUrl: './textarea-input.component.html',
  styleUrls: ['./textarea-input.component.less'],
})
export class TextareaInputComponent
  implements ControlValueAccessor, FormValueControl<string>
{
  private readonly stateDirective = inject(InputStateDirective);
  private readonly _counter = viewChild<ElementRef<HTMLElement>>('counter');

  readonly size = input<'s' | 'm'>('m');
  readonly placeholder = input<string>('');
  readonly resizable = input(true, { transform: booleanAttribute });
  readonly inputId = input<string>();
  readonly ariaLabel = input<string>('');
  // Lowercase like the native attribute: `maxlength="300"` also attaches Angular's MaxLengthValidator.
  readonly maxlength = input<number | undefined, unknown>(undefined, {
    transform: (v) =>
      v === null || v === undefined || v === '' ? undefined : numberAttribute(v),
  });

  // FormValueControl fields
  readonly value = model<string>('');
  readonly readonly = model<boolean>(false);
  readonly disabled = model<boolean>(false);

  protected readonly isDisabled = computed(
    () => this.stateDirective.isDisabled() || this.disabled(),
  );
  protected readonly isFocused = signal<boolean>(false);

  protected readonly emptyTemplate = contentChild(EmptyFormValueTemplateDirective, {
    read: TemplateRef,
    descendants: true,
  });
  protected readonly showEmptyTemplate = computed(
    () => this.readonly() && !this.value() && !!this.emptyTemplate(),
  );

  /** Red counter for a programmatic value over the limit (maxlength only blocks user input). */
  protected readonly isOverLimit = computed(
    () => this.value().length > (this.maxlength() ?? Infinity),
  );

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  readonly hasError = computed(() => this.stateDirective.value() === 'error');

  readonly wrapperClasses = computed(() => {
    const base = 'actee-textarea-input';
    const classes = [base];
    if (this.hasError()) classes.push(`${base}--error`);
    if (this.isDisabled()) classes.push(`${base}--disabled`);
    if (this.isFocused()) classes.push(`${base}--focused`);
    return classes.join(' ');
  });

  readonly textareaClasses = computed(() => {
    const base = 'actee-textarea-input__textarea';
    const classes = [base];
    if (this.hasError()) classes.push(`${base}--error`);
    if (this.isDisabled()) classes.push(`${base}--disabled`);
    if (this.isFocused()) classes.push(`${base}--focused`);
    classes.push(this.resizable() ? `${base}--resizable` : `${base}--no-resize`);
    return classes.join(' ');
  });

  protected handleInput(event: Event): void {
    const newValue = (event.target as HTMLTextAreaElement).value;
    this.value.set(newValue);
    this.onChange(newValue);
  }

  protected handleFocus(): void {
    this.isFocused.set(true);
  }

  protected handleBlur(): void {
    this.isFocused.set(false);
    this.onTouched();
  }

  protected handleKeydown(event: KeyboardEvent): void {
    const max = this.maxlength();
    if (max === undefined) return;
    // Enter inserts a newline; AltGr (Ctrl+Alt) and macOS Option insert characters; spreading counts an emoji as one.
    const addsACharacter =
      ([...event.key].length === 1 || event.key === 'Enter') &&
      !event.metaKey &&
      (!event.ctrlKey || event.altKey);
    if (addsACharacter)
      this._flashIfOverLimit(event.target as HTMLTextAreaElement, 1, max);
  }

  protected handlePaste(event: ClipboardEvent): void {
    const max = this.maxlength();
    if (max === undefined) return;
    // The textarea normalizes CRLF to LF: count the pasted text as it will be inserted.
    const pasted = event.clipboardData?.getData('text').replace(/\r\n/g, '\n') ?? '';
    this._flashIfOverLimit(event.target as HTMLTextAreaElement, pasted.length, max);
  }

  writeValue(value: string): void {
    this.value.set(value || '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.stateDirective.isDisabled.set(isDisabled);
  }

  /** Flashes the counter red for 1 s when the native maxlength blocks or truncates an insertion. */
  private _flashIfOverLimit(
    textarea: HTMLTextAreaElement,
    added: number,
    max: number,
  ): void {
    const selected = textarea.selectionEnd - textarea.selectionStart;
    if (this.value().length - selected + added <= max) return;
    // Native Web Animations API: restarts on every call and needs no timer.
    const red = 'var(--text-error)';
    const bold = 'var(--desktop-text-sd-bold-font-weight)';
    this._counter()?.nativeElement.animate(
      { color: [red, red], fontWeight: [bold, bold] },
      1000,
    );
  }
}
