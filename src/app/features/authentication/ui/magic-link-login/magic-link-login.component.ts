import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  email,
  form,
  FormField,
  FormRoot,
  required,
  type SchemaPathTree,
} from '@angular/forms/signals';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldDescriptionDirective } from '@shared/components/forms/field-label/field-description.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { NotificationService } from '@shared/components/notification/notification.service';
import { getMessageError } from '@shared/tools/error-messages';
import { AuthenticationFacade } from '@features/authentication/authentication.facade';

interface MagicLinkFormModel {
  email: string;
  rememberEmail: boolean;
}

const CONFIRMATION_MESSAGE =
  "Si un compte existe pour cette adresse, un lien de connexion vient d'être envoyé.";
const REMEMBERED_EMAIL_KEY = 'magic_link_email';

@Component({
  selector: 'ipper-magic-link-login',
  templateUrl: './magic-link-login.component.html',
  styleUrl: './magic-link-login.component.less',
  imports: [
    FormRoot,
    FormField,
    ButtonComponent,
    CheckboxComponent,
    ErrorMessageComponent,
    FieldDescriptionDirective,
    FieldLabelComponent,
    FormFieldComponent,
    IconComponent,
    InputComponent,
    LinkComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MagicLinkLoginComponent {
  private readonly _facade = inject(AuthenticationFacade);
  private readonly _notification = inject(NotificationService);

  protected readonly model = signal<MagicLinkFormModel>({
    email: window.localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '',
    rememberEmail: true,
  });
  protected readonly form = form(this.model, (p) => this.buildSchema(p));
  protected readonly requestSent = signal(false);
  protected readonly featureUnavailable = signal(false);

  protected resetRequest(): void {
    this.model.update((current) => ({ ...current, email: '' }));
    this.requestSent.set(false);
  }

  protected async sendMagicLink(): Promise<void> {
    if (this.form.email().invalid()) {
      return;
    }
    const { email: emailValue, rememberEmail } = this.model();
    if (rememberEmail) {
      window.localStorage.setItem(REMEMBERED_EMAIL_KEY, emailValue);
    } else {
      window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    }
    try {
      await this._facade.requestMagicLink(emailValue);
      this._notification.success({ description: CONFIRMATION_MESSAGE });
      this.requestSent.set(true);
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === 403) {
        // Feature disabled on this environment (backend guard).
        this.featureUnavailable.set(true);
      } else {
        // Any other failure keeps the neutral confirmation: the page must
        // never reveal whether the email matches an account.
        this.requestSent.set(true);
      }
    }
  }

  private buildSchema(p: SchemaPathTree<MagicLinkFormModel>): void {
    required(p.email, { message: getMessageError('ER_002') });
    email(p.email, {
      message: 'Adresse email invalide (format attendu : nom@domaine.fr).',
    });
  }
}
