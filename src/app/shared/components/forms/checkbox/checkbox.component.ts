import { _IdGenerator } from '@angular/cdk/a11y';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

const optionalBooleanAttribute = (value: unknown): boolean | undefined => {
  if (value === undefined || value === null) return undefined;
  return booleanAttribute(value);
};

@Component({
  selector: 'actee-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CheckboxComponent),
      multi: true,
    },
  ],
  templateUrl: './checkbox.component.html',
  styleUrls: ['./checkbox.component.less'],
  host: {
    class: 'actee-checkbox',
  },
  encapsulation: ViewEncapsulation.None,
})
export class CheckboxComponent implements ControlValueAccessor {
  readonly checked = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly checkboxId = input(inject(_IdGenerator).getId('actee-checkbox'));
  readonly checkedChange = output<boolean>();

  protected readonly isControlled = computed(() => this.checked() !== undefined);
  protected readonly internalChecked = linkedSignal(() => this.checked() ?? false);

  private onChange: (value: boolean) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  protected handleClick(): void {
    if (this.disabled()) {
      return;
    }

    let newValue: boolean;
    if (this.isControlled()) {
      newValue = !this.checked();
    } else {
      newValue = !this.internalChecked();
      this.internalChecked.set(newValue);
    }
    this.onChange(newValue);
    this.onTouched();
    this.checkedChange.emit(newValue);
  }

  protected handleKeydown(event: Event): void {
    if (this.disabled()) {
      return;
    }

    event.preventDefault();
    this.handleClick();
  }

  writeValue(value: boolean): void {
    this.internalChecked.set(value ?? false);
  }

  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
}
