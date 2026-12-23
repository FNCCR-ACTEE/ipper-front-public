import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  forwardRef,
  input,
  signal,
  TemplateRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { EmptyFormValueTemplateDirective } from '@shared/components/forms/directives/input.directives';

@Component({
  selector: 'actee-radio-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => RadioGroupComponent),
      multi: true,
    },
  ],
  imports: [NgTemplateOutlet],
  templateUrl: './radio-group.component.html',
  styleUrls: ['./radio-group.component.less'],
  host: {
    role: 'radiogroup',
    '[class]': 'containerClasses()',
  },
})
export class RadioGroupComponent<T = unknown> implements ControlValueAccessor {
  readonly readonly = input(false, { transform: booleanAttribute });

  protected readonly emptyTemplate = contentChild(EmptyFormValueTemplateDirective, {
    read: TemplateRef,
    descendants: true,
  });

  private readonly _value = signal<T | undefined>(undefined);
  private readonly _disabled = signal(false);

  readonly value = this._value.asReadonly();
  readonly disabled = this._disabled.asReadonly();

  private onChange: (value: T) => void = () => undefined;

  private onTouched: () => void = () => undefined;

  protected readonly showEmptyTemplate = computed(
    () => this.readonly() && this._value() === undefined && !!this.emptyTemplate(),
  );

  protected readonly containerClasses = computed(() => {
    const base = 'actee-radio-group';
    return this.readonly() ? `${base} ${base}--readonly` : base;
  });

  select(value: T): void {
    this._value.set(value);
    this.onChange(value);
    this.onTouched();
  }

  writeValue(value: T): void {
    this._value.set(value);
  }

  registerOnChange(fn: (value: T) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this._disabled.set(isDisabled);
  }
}
