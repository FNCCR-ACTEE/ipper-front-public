import { _IdGenerator } from '@angular/cdk/a11y';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  model,
  output,
  TemplateRef,
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { FormValueControl } from '@angular/forms/signals';
import {
  AllowedPatternDirective,
  EmptyFormValueTemplateDirective,
  InputStateDirective,
  TypeInputDirective,
} from '@shared/components/forms/directives/input.directives';

export type InputSize = 's' | 'm' | 'small' | 'medium';

@Component({
  selector: 'actee-input',
  imports: [CommonModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputComponent),
      multi: true,
    },
  ],
  hostDirectives: [
    {
      directive: InputStateDirective,
      inputs: ['state'],
      outputs: ['stateChange'],
    },
    {
      directive: TypeInputDirective,
      inputs: ['type'],
    },
    {
      directive: AllowedPatternDirective,
      inputs: ['acteeAllowedPattern'],
    },
  ],
  templateUrl: './input.component.html',
  styleUrls: ['./input.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputComponent implements ControlValueAccessor, FormValueControl<string> {
  private readonly _stateDirective = inject(InputStateDirective);

  // FormValueControl fields
  readonly value = model<string>('');
  readonly readonly = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly type = input<HTMLInputElement['type']>('text');
  readonly min = input<string | undefined>();
  readonly max = input<string | undefined>();

  readonly placeholder = input<string>('');
  readonly size = input<InputSize>('m');
  readonly ariaLabel = input<string>('');
  readonly ariaDescribedBy = input<string>('');
  readonly autocomplete = input<string>('off');
  readonly inputId = input<string>(inject(_IdGenerator).getId('actee-input__input'));

  readonly inputChange = output<string>();
  readonly inputBlur = output<void>();
  readonly inputFocus = output<void>();

  protected readonly emptyTemplate = contentChild(EmptyFormValueTemplateDirective, {
    read: TemplateRef,
    descendants: true,
  });

  protected readonly showEmptyTemplate = computed(
    () => this.readonly() && !this.value() && !!this.emptyTemplate(),
  );

  protected readonly state = this._stateDirective.value;
  protected readonly containerClasses = computed(() => {
    const base = 'actee-input-container';
    const classes = `actee-input-base-container ${base}`;
    return this.readonly() ? `${classes} ${base}--readonly` : classes;
  });

  // computed isDisabled à conserver durant la double phase CVA / FormValueControl
  protected readonly isDisabled = computed(
    () => this._stateDirective.isDisabled() || this.disabled(),
  );

  protected readonly inputClasses = computed<string>(() => {
    const baseClass = 'actee-input';
    const sizeClass = `actee-input--${this.size()}`;
    const stateClass = this._stateDirective.stateClass();

    return [baseClass, sizeClass, stateClass].filter(Boolean).join(' ');
  });

  onModelChange(newValue: string): void {
    this.value.set(newValue);
    this._onChange(newValue);
    this.inputChange.emit(newValue);
  }

  onBlur(): void {
    this._onTouched();
    this.inputBlur.emit();
  }

  onFocus(): void {
    this.inputFocus.emit();
  }

  writeValue(value: string): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this._onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this._stateDirective.isDisabled.set(isDisabled);
  }

  private _onChange: (value: string) => void = () => undefined;

  private _onTouched: () => void = () => undefined;
}
