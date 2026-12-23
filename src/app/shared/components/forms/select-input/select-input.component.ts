import { _IdGenerator } from '@angular/cdk/a11y';
import { CdkOverlayOrigin } from '@angular/cdk/overlay';
import { CommonModule, NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  model,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { FormValueControl } from '@angular/forms/signals';
import { PopoverDirective } from '@shared/directives/popover.directive';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { SelectOverlayDirective } from '@shared/directives/select-overlay.directive';
import { cssClasses } from '@shared/tools/css-classes.utils';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { SelectListboxValue } from '@shared/components/listbox/listbox.types';
import {
  EmptyFormValueTemplateDirective,
  InputStateDirective,
} from '@shared/components/forms/directives/input.directives';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';

export interface SelectOption {
  value: SelectOptionValue;
  label: string;
  disabled?: boolean;
  /** Infobulle affichée quand l'option est désactivée (ex. conversion impossible). */
  disabledHint?: string;
  hasSeparator?: boolean;
}

export type SelectOptionValue = string | number | null;

export const SELECT_DEFAULT_MAX_HEIGHT_PX = 200;

@Component({
  selector: 'actee-select-input',
  imports: [
    CommonModule,
    NgTemplateOutlet,
    CdkOverlayOrigin,
    IconComponent,
    ButtonLinkComponent,
    PopoverDirective,
    SelectOverlayDirective,
    ListboxComponent,
    ListboxItemComponent,
    TooltipDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClass()',
    '(focusout)': 'onFocusOut()',
  },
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
      useExisting: forwardRef(() => SelectInputComponent),
      multi: true,
    },
  ],
  templateUrl: './select-input.component.html',
  styleUrls: ['./select-input.component.less'],
  encapsulation: ViewEncapsulation.None,
})
export class SelectInputComponent<T, V extends SelectListboxValue>
  implements ControlValueAccessor, FormValueControl<V | null>
{
  private readonly _formField = inject(FormFieldComponent, { optional: true });
  private readonly _stateDirective = inject(InputStateDirective);
  private readonly _acteePopover = viewChild(PopoverDirective);

  readonly variant = input<'default' | 'link'>('default');
  readonly size = input<'s' | 'm' | 'l'>('m');
  readonly options = input.required<(T & SelectOption)[]>();
  readonly placeholder = input<string>('Veuillez choisir une option');
  readonly inputId = input<string>(inject(_IdGenerator).getId('select-input__input'));
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly searchable = input(false, { transform: booleanAttribute });
  readonly search = model('');
  readonly searchPlaceholder = input('');
  readonly maxHeight = input(SELECT_DEFAULT_MAX_HEIGHT_PX);
  readonly overlayMinWidth = input<string | number>('');
  readonly ariaLabel = input<string>();
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly disabled = model<boolean>(false);
  readonly value = model<V | null>(null);

  readonly labelId = computed(() => this._formField?.labelId());

  protected readonly emptyTemplate = contentChild(EmptyFormValueTemplateDirective, {
    read: TemplateRef,
    descendants: true,
  });

  protected readonly listbox = contentChild(ListboxComponent);

  protected readonly templateRefOption =
    contentChild<TemplateRef<T & SelectOption>>('optionTemplate');

  protected readonly templateRefInput = contentChild<TemplateRef<T>>('inputTemplate');

  protected readonly overlayOrigin = viewChild.required(CdkOverlayOrigin);

  protected readonly isOpen = computed(() => this._acteePopover()?.isOpen() ?? false);

  private onChange!: (value: V) => void;
  private onTouched!: () => void;

  readonly hasError = computed(() => this._stateDirective.value() === 'error');

  readonly hostClass = computed(() => {
    const cssClass = 'actee-select-input';
    if (this.showEmptyTemplate()) return cssClass;

    return cssClasses(cssClass, {
      size: this.size(),
      error: this.hasError(),
      disabled: this.disabled(),
      readonly: this.readonly(),
      open: this.isOpen(),
    });
  });

  readonly selectTriggerClasses = computed(() =>
    cssClasses('actee-select-input__trigger', {
      error: this.hasError(),
      disabled: this.disabled(),
      readonly: this.readonly(),
      open: this.isOpen(),
    }),
  );

  readonly selectedOption = computed(() => {
    const value = this.value();
    if (this.multiple()) {
      const values = (Array.isArray(value) ? value : []) as SelectOptionValue[];
      return this.options().filter((opt) => values.includes(opt.value));
    }
    return this.options().find((opt) => opt.value === value);
  });

  readonly selectedLabel = computed(() => {
    const fallback = this.readonly() ? '-' : this.placeholder();
    const selectedOption = this.selectedOption();
    if (this.multiple()) {
      const options = selectedOption as (T & SelectOption)[];
      return options.length > 0 ? options.map(({ label }) => label).join(', ') : fallback;
    }
    return (selectedOption as (T & SelectOption) | undefined)?.label || fallback;
  });

  readonly hasValue = computed(() => {
    const value = this.value();
    return value !== null && value !== undefined && value !== '';
  });

  protected readonly showEmptyTemplate = computed(
    () => this.readonly() && !this.hasValue() && !!this.emptyTemplate(),
  );

  protected onDetach(): void {
    this.onTouched?.();
  }

  protected onFocusOut(): void {
    if (!this.isOpen()) {
      this.onTouched?.();
    }
  }

  protected onListboxValueChange(value: V | null): void {
    if (value === null || value === undefined) return;
    this.value.set(value);
    if (this.onChange) {
      this.onChange(value);
    }
    if (this.multiple()) return;

    this.closeDropdown();
  }

  protected onOptionClicked(): void {
    if (this.multiple()) return;

    queueMicrotask(() => this.closeDropdown());
  }

  protected toggleDropdown(
    elementToFocus: 'first' | 'last' | 'current' = 'current',
  ): void {
    if (this.disabled() || this.readonly()) return;

    if (this.isOpen()) {
      this._acteePopover()?.close();
    } else {
      this._acteePopover()?.open(elementToFocus);
    }

    if (!this.isOpen() && this.onTouched) {
      this.onTouched();
    }
  }

  protected closeDropdown(): void {
    this._close();
    if (this.onTouched) {
      this.onTouched();
    }
  }

  protected onBackdropClick(): void {
    this.closeDropdown();
  }

  writeValue(value: V): void {
    this._close();
    this.value.set(value);
  }

  registerOnChange(fn: (value: V) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  private _close(): void {
    this._acteePopover()?.close();
  }
}
