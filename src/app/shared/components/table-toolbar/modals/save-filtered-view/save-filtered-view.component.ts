import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import type { SelectOption } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ErrorMessagePipe } from '@shared/pipes/error-message.pipe';
import { ModalClose, ModalService } from '@shared/components/modal/modal.service';

export interface SaveFilteredViewModalResult {
  icon: string;
  name: string;
}

const ICON_OPTIONS: SelectOption[] = [
  { value: 'tag', label: 'Etiquette' },
  { value: 'star', label: 'Etoile' },
  { value: 'pin', label: 'Epingle' },
];

@Component({
  selector: 'ipper-save-filtered-view',
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    ErrorMessageComponent,
    FormFieldComponent,
    FieldLabelComponent,
    InputComponent,
    IconComponent,
    ErrorMessagePipe,
  ],
  templateUrl: './save-filtered-view.component.html',
  styleUrl: './save-filtered-view.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SaveFilteredViewComponent {
  private readonly modalService = inject(ModalService);
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    icon: this.fb.control<string>(ICON_OPTIONS[0].value as string, [Validators.required]),
    name: this.fb.control('', [Validators.required]),
  });

  protected readonly modalData = computed(() => {
    return this.modalService.data() as
      | {
          viewFilterName: string;
          viewFilterIcon?: string;
          existingViewFilterNames?: string[];
        }
      | undefined;
  });

  protected readonly viewFilterName = input<string>('');

  protected readonly iconOptions = () => ICON_OPTIONS;

  constructor() {
    afterNextRender(() => {
      if (this.modalData()?.viewFilterName) {
        if (this.modalData()?.existingViewFilterNames) {
          this.form.controls.name.addValidators((control) => {
            return !this.modalData()?.existingViewFilterNames?.includes(
              control.value ?? '',
            )
              ? null
              : { nameNotUnique: true };
          });
        }

        const icon = this.modalData()?.viewFilterIcon;
        this.form.patchValue({
          name: this.modalData()?.viewFilterName,
          ...(icon ? { icon } : {}),
        });
      }
    });
  }

  protected cancel(): void {
    this.modalService.close();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const result: SaveFilteredViewModalResult = {
      icon: value.icon ?? '',
      name: value.name?.trim() ?? '',
    };

    const closeValue: ModalClose<SaveFilteredViewModalResult> = {
      type: 'close',
      value: result,
    };
    this.modalService.close(closeValue);
  }
}
