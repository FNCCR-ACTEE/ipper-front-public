import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  OnInit,
  output,
  runInInjectionContext,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import {
  FormValueControl,
  transformedValue,
  TransformedValueSignal,
  ValidationError,
} from '@angular/forms/signals';
import {
  OverlayHandle,
  OverlayStackService,
} from '@shared/services/overlay-stack.service';
import {
  DateType,
  formatDate,
  MAX_YEAR_RANGE_LENGTH,
  parseDate,
  validateDateInput,
} from '@shared/tools/date.utils';

import { _IdGenerator } from '@angular/cdk/a11y';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
} from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  AbstractControl,
  ControlValueAccessor,
  FormControl,
  FormsModule,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { DatepickerComponent } from '@shared/components/forms/datepicker/datepicker.component';
import {
  EmptyFormValueTemplateDirective,
  InputStateDirective,
} from '@shared/components/forms/directives/input.directives';
import {
  InputComponent,
  InputSize,
} from '@shared/components/forms/input/input.component';

export const INPUT_DATEPICKER_INVALID_FORMAT_ERROR = 'invalidDateFormat' as const;
export const INPUT_DATEPICKER_INVALID_DATE_ERROR = 'invalidDate' as const;

export interface InputDatepickerFormatError {
  actual: string;
  expected: string;
}

export interface InputDatepickerDateError {
  actual: string;
}

export function hasInvalidDateFormatError(
  control: AbstractControl,
): control is AbstractControl & {
  errors: { [INPUT_DATEPICKER_INVALID_FORMAT_ERROR]: InputDatepickerFormatError };
} {
  return control.errors?.[INPUT_DATEPICKER_INVALID_FORMAT_ERROR] != null;
}

export function hasInvalidDateError(
  control: AbstractControl,
): control is AbstractControl & {
  errors: { [INPUT_DATEPICKER_INVALID_DATE_ERROR]: InputDatepickerDateError };
} {
  return control.errors?.[INPUT_DATEPICKER_INVALID_DATE_ERROR] != null;
}

/**
 * Signal forms flavour of the two errors above, surfaced through `field().errors()` when the
 * component is bound with `[formField]`. Same payload, built from the same place — see
 * `buildValidationError` — so the two form APIs can never disagree.
 */
type InputDatepickerValidationError =
  | (ValidationError & {
      kind: typeof INPUT_DATEPICKER_INVALID_FORMAT_ERROR;
    } & InputDatepickerFormatError)
  | (ValidationError & {
      kind: typeof INPUT_DATEPICKER_INVALID_DATE_ERROR;
    } & InputDatepickerDateError);

@Component({
  selector: 'actee-input-datepicker',
  imports: [
    ReactiveFormsModule,
    FormsModule,
    NgTemplateOutlet,
    DatepickerComponent,
    IconComponent,
    InputComponent,
    CdkConnectedOverlay,
    CdkOverlayOrigin,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: InputStateDirective,
      inputs: ['state'],
      outputs: ['stateChange'],
    },
  ],
  host: {},
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputDatepickerComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => InputDatepickerComponent),
      multi: true,
    },
  ],
  templateUrl: './input-datepicker.component.html',
  styleUrls: ['./input-datepicker.component.less'],
})
export class InputDatepickerComponent
  implements OnInit, ControlValueAccessor, FormValueControl<Date | null>, Validator
{
  protected readonly stateDirective = inject(InputStateDirective);
  private readonly injector = inject(Injector);
  private readonly overlayStack = inject(OverlayStackService);
  private overlayHandle?: OverlayHandle;
  private _resizeObserver?: ResizeObserver;

  readonly value = model<Date | null>(null);
  readonly disabled = model<boolean>(false);
  readonly readonly = model<boolean>(false);
  readonly placeholder = input<string>('Date au format JJ/MM/AAAA');
  readonly size = input<InputSize>('m');
  readonly minDate = input<Date | null>(null);
  readonly maxDate = input<Date | null>(null);

  readonly computedMin = computed(() =>
    this.type() === 'year'
      ? String(new Date().getFullYear() - MAX_YEAR_RANGE_LENGTH)
      : undefined,
  );
  readonly computedMax = computed(() =>
    this.type() === 'year'
      ? String(new Date().getFullYear() + MAX_YEAR_RANGE_LENGTH)
      : undefined,
  );
  readonly disabledDates = input<Date[]>([]);
  readonly disabledDays = input<number[]>([]);
  readonly ariaLabel = input<string>('');
  readonly inputId = input<string>(inject(_IdGenerator).getId('actee-date-input'));
  readonly type = input<DateType>('date');

  readonly dateBlur = output<void>();
  readonly dateFocus = output<void>();

  protected readonly dateFormat = computed(() => {
    switch (this.type()) {
      case 'date':
        return 'dd/mm/yyyy';
      case 'month':
        return 'mm/yyyy';
      case 'year':
        return 'yyyy';
    }
  });

  protected readonly allowedPattern = computed(() =>
    this.type() === 'year' ? /[0-9]/ : /[0-9/.: -]/,
  );

  protected readonly hasPicker = computed(() => this.type() === 'date');

  /** Due to custom date picker behaviour, we don't want to use the litteral date types */
  protected readonly computedInputType = computed(() => {
    switch (this.type()) {
      case 'date':
      case 'month':
        return 'text';
      case 'year':
        return 'number';
    }
  });

  protected readonly isDisabled = computed(
    () => this.stateDirective.isDisabled() || this.disabled(),
  );

  protected readonly overlayOrigin = viewChild.required(CdkOverlayOrigin);
  protected readonly connectedOverlay = viewChild.required(CdkConnectedOverlay);
  private readonly toggleButton =
    viewChild<ElementRef<HTMLButtonElement>>('toggleButton');

  protected readonly overlayPositions: ConnectedPosition[] = [
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 8,
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -8,
    },
    {
      originX: 'end',
      originY: 'bottom',
      overlayX: 'end',
      overlayY: 'top',
      offsetY: 8,
    },
  ];

  protected readonly isOpen = signal<boolean>(false);
  protected readonly isFocused = signal<boolean>(false);
  protected readonly state = this.stateDirective.value;
  protected readonly inputControl = new FormControl('');

  /**
   * The raw text the user sees, kept in sync with `value` through parse/format.
   *
   * `transformedValue` is what makes the parse errors visible to signal forms: when the component
   * is bound with `[formField]`, the errors returned by `parse` are reported to that field and show
   * up in `field().errors()` / `field().invalid()`. Outside of a signal forms context (reactive
   * forms, `ngModel`, standalone) nothing is reported and the same errors are re-published through
   * the `Validator` implementation below.
   *
   * Held in a signal and created in `ngOnInit` — deliberately *not* a `computed()`/`linkedSignal()`,
   * even though both would defer the call late enough to dodge the DI cycle below. `transformedValue`
   * writes a signal internally (it registers its errors on the `FormField` directive's parse-error
   * channel), and Angular forbids signal writes from inside a `computed`/`linkedSignal` computation
   * (NG0600) — verified: swapping this for either throws that error under `[formField]`. `ngOnInit`
   * is a plain method, not a reactive derivation, so it has no such restriction.
   *
   * `ngOnInit` also happens to be exactly late enough on its own: `transformedValue` resolves the
   * signal forms parse-error token from the `FormField` directive sitting on this same element, and
   * that directive itself injects our `NG_VALUE_ACCESSOR`. Building it during construction would
   * close a DI cycle (NG0200) between the two. By `ngOnInit`, every directive on the node exists.
   */
  private readonly transformed = signal<TransformedValueSignal<string> | undefined>(
    undefined,
  );

  protected readonly rawValue = computed(() => this.transformed()?.() ?? '');

  private onChange!: (value: Date | null) => void;
  private onTouched!: () => void;
  private onValidatorChange!: () => void;

  protected readonly emptyTemplate = contentChild(EmptyFormValueTemplateDirective, {
    read: TemplateRef,
    descendants: true,
  });

  protected readonly showEmptyTemplate = computed(
    () => this.readonly() && !this.value() && !!this.emptyTemplate(),
  );

  ngOnInit(): void {
    const transformed = runInInjectionContext(this.injector, () =>
      transformedValue<Date | null, string>(this.value, {
        parse: (rawValue) => {
          const raw = rawValue ?? '';
          const error = this.buildValidationError(raw);
          return { value: parseDate(raw, this.type()), error: error ?? undefined };
        },
        format: (date) => (date ? formatDate(date, this.type()) : ''),
      }),
    );
    this.transformed.set(transformed);
  }

  constructor() {
    const destRef = inject(DestroyRef);
    destRef.onDestroy(() => {
      this._resizeObserver?.disconnect();
      this.overlayHandle?.unregister();
    });
  }

  protected toggleCalendar(): void {
    if (this.disabled()) return;
    if (this.isOpen()) {
      this.closeCalendar();
    } else {
      this.isOpen.set(true);
      this.overlayHandle = this.overlayStack.register(() => {
        this.restoreFocus();
        this.isOpen.set(false);
        this.isFocused.set(false);
        this.onTouched?.();
      });
    }
  }

  protected closeCalendar(): void {
    this._resizeObserver?.disconnect();
    this._resizeObserver = undefined;
    this.overlayHandle?.close();
    this.overlayHandle = undefined;
  }

  private restoreFocus(): void {
    const overlayElement = this.connectedOverlay().overlayRef?.overlayElement;
    if (overlayElement?.contains(document.activeElement)) {
      this.toggleButton()?.nativeElement.focus();
    }
  }

  protected onBackdropClick(): void {
    this.closeCalendar();
  }

  /**
   * The connected overlay computes its position on attach, but the calendar's size depends on
   * the displayed month and view. Observe the overlay size and recompute the position whenever
   * it changes so CDK can flip above the input once there is not enough room below.
   */
  protected onOverlayAttached(): void {
    const overlayRef = this.connectedOverlay().overlayRef;
    if (!overlayRef) return;

    this._resizeObserver?.disconnect();
    this._resizeObserver = new ResizeObserver(() => overlayRef.updatePosition());
    this._resizeObserver.observe(overlayRef.overlayElement);
  }

  protected onInputFocus(): void {
    this.isFocused.set(true);
    this.dateFocus.emit();
  }

  protected onInputBlur(): void {
    if (!this.isOpen()) {
      this.isFocused.set(false);
      this.onTouched();
      this.dateBlur.emit();
    }
  }

  protected onModelChange(value: string | number | null): void {
    this.transformed()?.set(value !== null && value !== undefined ? String(value) : '');
    this.onChange(this.value());
  }

  protected onDateSelected(date: Date | null): void {
    this.value.set(date);
    this.onChange(date);
    this.closeCalendar();
  }

  writeValue(value: Date | null): void {
    this.value.set(value);
    if (value === null) this.transformed()?.set(''); // Work around equal `null` transformValue not triggering a new parse
  }

  registerOnChange(fn: (value: Date | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  validate(): ValidationErrors | null {
    const error = this.buildValidationError(this.rawValue());
    if (!error) return null;

    return error.kind === INPUT_DATEPICKER_INVALID_FORMAT_ERROR
      ? {
          [INPUT_DATEPICKER_INVALID_FORMAT_ERROR]: {
            actual: error.actual,
            expected: error.expected,
          } satisfies InputDatepickerFormatError,
        }
      : {
          [INPUT_DATEPICKER_INVALID_DATE_ERROR]: {
            actual: error.actual,
          } satisfies InputDatepickerDateError,
        };
  }

  /**
   * Single source of truth for both form APIs: the signal forms errors reported by `parse` and the
   * `ValidationErrors` returned by `validate()` are built here so they can never drift apart.
   */
  private buildValidationError(rawValue: string): InputDatepickerValidationError | null {
    if (!rawValue) return null;

    const error = validateDateInput(rawValue, this.type());

    if (error === 'invalidFormat') {
      return {
        kind: INPUT_DATEPICKER_INVALID_FORMAT_ERROR,
        actual: rawValue,
        expected: this.dateFormat(),
      };
    }

    if (error === 'invalidDate') {
      return {
        kind: INPUT_DATEPICKER_INVALID_DATE_ERROR,
        actual: rawValue,
      };
    }

    return null;
  }
}
