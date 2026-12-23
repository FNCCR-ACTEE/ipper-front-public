import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  forwardRef,
  inject,
  input,
  model,
  TemplateRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { FormValueControl } from '@angular/forms/signals';

import {
  EmptyFormValueTemplateDirective,
  InputStateDirective,
  ReadonlyFormValueTemplateDirective,
} from '@shared/components/forms/directives/input.directives';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import {
  SWITCH_BUTTON,
  SWITCH_BUTTON_GROUP,
} from '@shared/components/forms/switch-button/switch-button-group.token';

@Component({
  selector: 'actee-switch-button-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SwitchButtonGroupComponent),
      multi: true,
    },
    {
      provide: SWITCH_BUTTON_GROUP,
      useExisting: forwardRef(() => SwitchButtonGroupComponent),
    },
  ],
  hostDirectives: [
    {
      directive: InputStateDirective,
      inputs: ['state'],
      outputs: ['stateChange'],
    },
  ],
  templateUrl: './switch-button-group.component.html',
  styleUrls: ['./switch-button-group.component.less'],
  host: {
    role: 'radiogroup',
    '[class]': 'containerClasses()',
    '[attr.aria-disabled]': 'isDisabled() || null',
  },
})
export class SwitchButtonGroupComponent<T = unknown>
  implements ControlValueAccessor, FormValueControl<T | undefined>
{
  private readonly stateDirective = inject(InputStateDirective);
  private readonly formField = inject(FormFieldComponent, {
    optional: true,
    skipSelf: true,
  });

  // FormValueControl fields
  readonly value = model<T | undefined>(undefined);
  readonly readonly = input<boolean>(false);
  readonly disabled = input<boolean>(false);

  protected readonly emptyTemplate = contentChild(EmptyFormValueTemplateDirective, {
    read: TemplateRef,
    descendants: true,
  });

  protected readonly readonlyTemplate = contentChild(ReadonlyFormValueTemplateDirective, {
    read: TemplateRef,
    descendants: true,
  });

  private readonly buttons = contentChildren(SWITCH_BUTTON, { descendants: true });

  private onChange: (value: T | undefined) => void = () => undefined;

  private onTouched: () => void = () => undefined;

  // Double implementation CVA / FormValueControl
  readonly isDisabled = computed(
    () => this.stateDirective.isDisabled() || this.disabled(),
  );

  protected readonly activeTemplate = computed(() => {
    if (!this.readonly()) return null;
    if (this.value() === undefined && this.emptyTemplate()) return this.emptyTemplate()!;
    if (this.value() !== undefined && this.readonlyTemplate())
      return this.readonlyTemplate()!;
    return null;
  });

  protected readonly containerClasses = computed(() => {
    const base = 'actee-switch-button-group';
    return this.readonly() ? `${base} ${base}--readonly` : base;
  });

  constructor() {
    if (typeof ngDevMode === 'undefined' || ngDevMode) {
      if (!this.formField) {
        console.warn(
          "[actee-switch-button-group] doit être placé à l'intérieur d'un <actee-form-field>.",
        );
      }
      afterRenderEffect(() => {
        if (this.readonly()) return;
        const count = this.buttons().length;
        if (count !== 2) {
          console.warn(
            `[actee-switch-button-group] attend exactement 2 <actee-switch-button> enfants, reçu ${count}.`,
          );
        }
      });
    }
  }

  select(value: T): void {
    this.value.set(value);
    this.onChange(value);
    this.onTouched();
  }

  writeValue(value: T | undefined): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: T | undefined) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.stateDirective.isDisabled.set(isDisabled);
  }
}
