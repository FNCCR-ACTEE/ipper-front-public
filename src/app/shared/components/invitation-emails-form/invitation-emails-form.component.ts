import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import {
  disabled,
  form,
  FormField,
  FormRoot,
  minLength,
  validate,
} from '@angular/forms/signals';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ChipsInputComponent } from '@shared/components/forms/chips-input/chips-input.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldDescriptionDirective } from '@shared/components/forms/field-label/field-description.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import {
  emailWithDomainValidator,
  invitationSubmitLabel,
  uniqueEmails,
} from '@shared/tools/email.utils';
import { getMessageError } from '@shared/tools/error-messages';

@Component({
  selector: 'ipper-invitation-emails-form',
  imports: [
    FormRoot,
    FormField,
    ButtonDirective,
    FormFieldComponent,
    FieldLabelComponent,
    FieldDescriptionDirective,
    ChipsInputComponent,
    ErrorMessageComponent,
    InfoboxComponent,
    IconComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './invitation-emails-form.component.html',
  styleUrl: './invitation-emails-form.component.less',
})
export class InvitationEmailsFormComponent {
  readonly emails = input<string[]>([]);
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly placeholder = input.required<string>();
  readonly description = input<string>();
  readonly maxEmails = input<number>();
  readonly submitting = input(false);
  readonly submitError = input<string | null>(null);
  readonly submitted = output<string[]>();
  readonly cancelled = output<void>();

  protected readonly emailValidator = emailWithDomainValidator;
  protected readonly isEmailInputInvalid = signal(false);

  private readonly _emails = linkedSignal(() => this.emails());
  private readonly _distinctEmailCount = computed(
    () => uniqueEmails(this._emails()).length,
  );

  protected readonly fieldError = computed((): string | null => {
    if (this.isEmailInputInvalid()) {
      return getMessageError('ER_044');
    }
    const max = this.maxEmails();
    if (max !== undefined && this._distinctEmailCount() > max) {
      return getMessageError('ER_045', { max });
    }
    return null;
  });

  protected readonly form = form(
    this._emails,
    (schema) => {
      minLength(schema, 1, { message: getMessageError('ER_002') });
      validate(schema, () => {
        const message = this.fieldError();
        return message ? { kind: 'emails', message } : undefined;
      });
      disabled(schema, () => this.submitting());
    },
    {
      submission: {
        action: async (emailsForm) => this.submitted.emit(emailsForm().value()),
      },
    },
  );

  protected readonly submitLabel = computed(() =>
    invitationSubmitLabel(this._distinctEmailCount()),
  );

  protected readonly canSubmit = computed(() => this.form().valid());
}
