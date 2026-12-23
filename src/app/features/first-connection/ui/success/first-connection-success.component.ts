import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ChipsInputComponent } from '@shared/components/forms/chips-input/chips-input.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { emailWithDomainValidator } from '@shared/tools/email.utils';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';

@Component({
  selector: 'ipper-first-connection-success',
  templateUrl: './first-connection-success.component.html',
  styleUrls: [
    '../first-connection-shared.less',
    './first-connection-success.component.less',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    FormFieldComponent,
    FieldLabelComponent,
    ChipsInputComponent,
    ButtonComponent,
    ButtonCardComponent,
    IconComponent,
    ButtonLinkComponent,
    BadgeComponent,
  ],
})
export class FirstConnectionSuccessComponent {
  private readonly _facade = inject(FirstConnectionTunnelFacade);

  protected readonly showDeclarationCta = this._facade.showDeclarationCta;
  protected readonly op = this._facade.op;

  protected readonly emailValidator = emailWithDomainValidator;

  protected readonly emailsControl = new FormControl<string[]>([], {
    nonNullable: true,
    validators: [Validators.required],
  });

  protected openOpSelection() {
    this._facade.openOpSelection();
  }

  protected readonly isSendingInvitations = this._facade.isSendingInvitations;

  protected async onSendInvitations(): Promise<void> {
    const emails = this.emailsControl.value;
    if (emails.length === 0) return;

    const emailsToRetry = await this._facade.sendInvitations(emails);
    this.emailsControl.reset(emailsToRetry);
  }

  protected goToConfiguration(): void {
    this._facade.goToConfiguration();
  }
}
