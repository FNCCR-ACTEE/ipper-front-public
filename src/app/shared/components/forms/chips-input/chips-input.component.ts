import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
  viewChild,
  viewChildren,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  FormControl,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { FormValueControl } from '@angular/forms/signals';
import { distinctUntilChanged, map } from 'rxjs';
import {
  EmptyFormValueTemplateDirective,
  InputStateDirective,
} from '@shared/components/forms/directives/input.directives';
import { ChipComponent } from '@shared/components/forms/chips-input/chip/chip.component';

export type ChipsInputType = 'text' | 'email';

@Component({
  selector: 'actee-chips-input',
  imports: [NgTemplateOutlet, ReactiveFormsModule, ChipComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ChipsInputComponent),
      multi: true,
    },
  ],
  hostDirectives: [
    {
      directive: InputStateDirective,
      inputs: ['state'],
      outputs: ['stateChange'],
    },
  ],
  templateUrl: './chips-input.component.html',
  styleUrls: ['./chips-input.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipsInputComponent
  implements ControlValueAccessor, FormValueControl<string[]>
{
  private readonly stateDirective = inject(InputStateDirective);

  readonly type = input<ChipsInputType>('text');
  readonly placeholder = input<string>('');
  readonly separators = input<string[]>([',', ';']);
  readonly ariaLabel = input<string>('');
  readonly inputId = input<string>();
  /** Ignore l'ajout d'une valeur déjà présente. */
  readonly unique = input(false, { transform: booleanAttribute });
  readonly emailValidator = input<ValidatorFn>(Validators.email);
  readonly keepInvalidPaste = input(false, { transform: booleanAttribute });

  // FormValueControl fields (Signal Forms). Le CVA ci-dessous reste en place pour
  // les usages Reactive Forms / ngModel : les deux chemins alimentent `value`.
  readonly value = model<string[]>([]);
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Index des chips à afficher en erreur (validation par élément). */
  readonly invalidChips = input<readonly number[]>([]);
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = input(false, { transform: booleanAttribute });
  readonly touch = output<void>();

  protected readonly emptyTemplate = contentChild(EmptyFormValueTemplateDirective, {
    read: TemplateRef,
    descendants: true,
  });

  readonly chipAdded = output<string>();
  readonly chipRemoved = output<{ value: string; index: number }>();
  readonly duplicatesIgnored = output<string[]>();

  protected readonly chipInput = viewChild<ElementRef<HTMLInputElement>>('chipInput');
  private readonly chipElements = viewChildren('chipElement', {
    read: ElementRef<HTMLElement>,
  });

  protected readonly inputControl = new FormControl('', { nonNullable: true });
  readonly invalidInputChange = outputFromObservable(
    this.inputControl.events.pipe(
      map(() => this.inputControl.invalid && this.inputControl.touched),
      distinctUntilChanged(),
    ),
  );
  protected readonly focused = signal<boolean>(false);
  protected readonly focusedChipIndex = signal<number | null>(null);

  private onChange?: (value: string[]) => void;
  private onTouched?: () => void;

  protected readonly isDisabled = computed(
    () => this.stateDirective.isDisabled() || this.disabled(),
  );
  protected readonly hasError = computed(
    () => this.stateDirective.value() === 'error' || (this.invalid() && this.touched()),
  );

  protected readonly showEmptyTemplate = computed(
    () => this.readonly() && this.value().length === 0 && !!this.emptyTemplate(),
  );

  protected readonly containerClasses = computed(() => {
    const classes = ['actee-input-base-container actee-chips-input-container'];

    if (this.focused()) classes.push('actee-chips-input-container--focused');
    if (this.isDisabled()) classes.push('actee-chips-input-container--disabled');
    if (this.readonly()) classes.push('actee-chips-input-container--readonly');
    if (this.hasError()) classes.push('actee-chips-input-container--error');

    return classes.join(' ');
  });

  constructor() {
    effect(() => {
      if (this.type() === 'email') {
        this.inputControl.setValidators(this.emailValidator());
      } else {
        this.inputControl.clearValidators();
      }
      this.inputControl.updateValueAndValidity();
    });

    effect(() => {
      if (this.isDisabled()) {
        this.inputControl.disable({ emitEvent: false });
      } else {
        this.inputControl.enable({ emitEvent: false });
      }
    });

    afterRenderEffect({
      earlyRead: () => {
        const index = this.focusedChipIndex();
        const valuesLength = this.value().length;
        if (index !== null && index < valuesLength) {
          const element = this.chipElements()[index];
          if (element?.nativeElement) {
            return { index, element };
          }
        }
        return null;
      },
      write: (data) => {
        const value = data();
        if (value?.element?.nativeElement) {
          value.element.nativeElement.focus();
        }
      },
    });
  }

  protected focusInput(): void {
    const input = this.chipInput();
    if (input && !this.isDisabled() && !this.readonly()) {
      input.nativeElement.focus();
    }
  }

  protected onKeyDown(event: KeyboardEvent): void {
    const value = this.inputControl.value.trim();

    if (event.key === 'Enter' && value) {
      event.preventDefault();
      if (this.inputControl.valid) {
        this.addChips([value]);
      } else {
        this.inputControl.markAsTouched();
      }
    }

    if (event.key === 'Backspace' && !value && this.value().length > 0) {
      this.removeChip(this.value().length - 1);
    }

    if (event.key === 'ArrowLeft' && !value && this.value().length > 0) {
      event.preventDefault();
      this.focusedChipIndex.set(this.value().length - 1);
    }

    const separators = this.separators();
    if (separators.includes(event.key)) {
      event.preventDefault();
      if (value && this.inputControl.valid) {
        this.addChips([value]);
      } else if (value) {
        this.inputControl.markAsTouched();
      }
    }
  }

  protected onChipKeyDown(event: KeyboardEvent, index: number): void {
    const valuesLength = this.value().length;

    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        if (index > 0) {
          this.focusedChipIndex.set(index - 1);
        }
        break;

      case 'ArrowRight':
        event.preventDefault();
        if (index < valuesLength - 1) {
          this.focusedChipIndex.set(index + 1);
        } else {
          // Move to input
          this.focusedChipIndex.set(null);
          this.focusInput();
        }
        break;

      case 'Backspace':
      case 'Delete':
        event.preventDefault();
        this.removeChip(index);
        if (valuesLength > 1) {
          const newIndex = index > 0 ? index - 1 : 0;
          this.focusedChipIndex.set(newIndex);
        } else {
          this.focusedChipIndex.set(null);
          this.focusInput();
        }
        break;
    }
  }

  protected onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pastedText = event.clipboardData?.getData('text') || '';
    const separators = this.separators();
    const regex = new RegExp(
      // `-` doit etre echappe : non echappe, deux separateurs l'encadrant
      // forment un intervalle (`[x-z]`), voire un `SyntaxError` si l'intervalle
      // est inverse (`[z-a]`), et le collage est alors perdu silencieusement.
      `[${separators.map((s) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')).join('')}\\n\\r]`,
    );

    const values = pastedText
      .split(regex)
      .map((v) => v.trim())
      .filter((v) => v.length > 0);

    const invalidValues: string[] = [];
    const validValues = values.filter((value) => {
      if (this.type() !== 'email') {
        return true;
      }
      const isValid = new FormControl(value, this.emailValidator()).valid;
      if (!isValid) {
        invalidValues.push(value);
      }
      return isValid;
    });
    this.addChips(validValues);

    if (this.keepInvalidPaste() && invalidValues.length > 0) {
      this.inputControl.setValue(`${this.inputControl.value}${invalidValues.join(', ')}`);
      this.inputControl.markAsTouched();
    }
  }

  protected onBlur(): void {
    this.onTouched?.();
    this.touch.emit();
    this.focused.set(false);
    this.inputControl.markAsTouched();

    const value = this.inputControl.value.trim();
    if (value && this.inputControl.valid) {
      this.addChips([value]);
    }
  }

  protected onFocus(): void {
    this.focused.set(true);
    this.inputControl.markAsUntouched();
  }

  protected removeChip(index: number, event?: Event): void {
    event?.stopPropagation();

    const value = this.value()[index];
    const newValues = this.value().filter((_, i) => i !== index);
    this.value.set(newValues);
    this.onChange?.(newValues);
    this.chipRemoved.emit({ value, index });
  }

  /**
   * Ajoute les valeurs une à une ; les doublons ignorés (mode `unique`) sont
   * signalés en une seule émission de `duplicatesIgnored`.
   */
  private addChips(values: string[]): void {
    const duplicates: string[] = [];
    for (const value of values) {
      if (this.addChip(value) === 'duplicate') {
        duplicates.push(value);
      }
    }
    if (duplicates.length > 0) {
      this.duplicatesIgnored.emit(duplicates.map((value) => value.trim()));
    }
  }

  private addChip(value: string): 'added' | 'duplicate' | 'empty' {
    const trimmed = value.trim();
    if (!trimmed) return 'empty';

    if (this.unique() && this.value().includes(trimmed)) {
      this.inputControl.reset();
      return 'duplicate';
    }

    const newValues = [...this.value(), trimmed];
    this.value.set(newValues);
    this.onChange?.(newValues);
    this.inputControl.reset();
    this.chipAdded.emit(trimmed);
    return 'added';
  }

  writeValue(value: string[]): void {
    this.value.set(value || []);
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.stateDirective.isDisabled.set(isDisabled);
  }
}
