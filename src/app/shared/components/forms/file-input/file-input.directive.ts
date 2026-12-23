import { _IdGenerator } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { FormValueControl } from '@angular/forms/signals';
import { cssClasses } from '@shared/tools/css-classes.utils';
import { InputStateDirective } from '@shared/components/forms/directives/input.directives';

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[acteeFileInput]',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FileInputDirective),
      multi: true,
    },
  ],
  imports: [NgTemplateOutlet],
  templateUrl: './file-input.directive.html',
  styleUrl: './file-input.directive.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': 'hostClass()',
    '[attr.id]': 'id()',
    '[disabled]': 'disabled() || null',
    '(click)': '!disabled() && inputEl().click()',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave($event)',
    '(drop)': 'onDrop($event)',
    '[style.display]': 'disabled() || readonly() ? "none" : null',
  },
  hostDirectives: [
    {
      directive: InputStateDirective,
      inputs: ['state'],
      outputs: ['stateChange'],
    },
  ],
})
export class FileInputDirective
  implements ControlValueAccessor, FormValueControl<File[]>
{
  readonly inputId = inject(_IdGenerator).getId('actee-file-input__input');
  private readonly stateDirective = inject(InputStateDirective);

  readonly id = input(inject(_IdGenerator).getId('actee-file-input'));
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly accept = input('');

  // FormValueControl contract
  readonly readonly = input<boolean>(false);
  readonly disabled = model<boolean>(false);

  protected readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');
  protected readonly inputEl = computed(() => this.inputRef().nativeElement);

  /** List of files — also serves as the FormValueControl value model */
  readonly files = model<File[]>([]);
  readonly value = this.files;

  protected readonly hostClass = computed(() =>
    [
      cssClasses('actee-file-input', {
        dragover: this.dragover(),
        disabled: this.disabled(),
      }),
      this.stateDirective.stateClass(),
    ]
      .filter(Boolean)
      .join(' '),
  );

  readonly dragover = signal(false);

  private onChange: (value: File[]) => void = () => undefined;

  private onTouched: () => void = () => undefined;

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();

    this.dragover.set(false);

    if (event.dataTransfer?.files) {
      this._saveFiles(event.dataTransfer.files);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();

    this.dragover.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();

    this.dragover.set(false);
  }

  onInputChange(): void {
    const files = this.inputEl()?.files ?? ([] as unknown as FileList);
    this._saveFiles(files);
  }

  writeValue(value: File[]): void {
    this.files.set(value ?? []);
  }

  registerOnChange(fn: (value: File[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  private _saveFiles(fileList: FileList): void {
    if (!fileList.length) return;
    const newFiles = Array.from(fileList);
    this.files.update((files) => (this.multiple() ? [...files, ...newFiles] : newFiles));
    this.onChange(this.files());
    this.onTouched();
  }
}
