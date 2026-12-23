import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { CreateOpApiKeyFormService } from '@domains/acces-distants/form/create-op-api-key.service';
import {
  OP_API_KEY_DURATIONS,
  OpApiKeyDuration,
} from '@domains/acces-distants/form/create-op-api-key.model';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { AccesDistantsCreationFacade } from '../../acces-distants-creation.facade';
import { AccesDistantsKeySummaryComponent } from '../acces-distants-key-summary/acces-distants-key-summary.component';

@Component({
  selector: 'ipper-acces-distants-creation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [CreateOpApiKeyFormService, AccesDistantsCreationFacade],
  imports: [
    FormRoot,
    FormField,
    FormFieldComponent,
    FieldLabelComponent,
    InputComponent,
    CheckboxComponent,
    ErrorMessageComponent,
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    InfoboxComponent,
    AccesDistantsKeySummaryComponent,
  ],
  templateUrl: './acces-distants-creation.component.html',
  styleUrl: './acces-distants-creation.component.less',
})
export class AccesDistantsCreationComponent {
  private readonly _facade = inject(AccesDistantsCreationFacade);

  protected readonly form = this._facade.form;
  protected readonly saving = this._facade.saving;
  protected readonly serverError = this._facade.serverError;
  protected readonly recap = this._facade.recap;
  protected readonly copyError = this._facade.copyError;
  protected readonly durations = OP_API_KEY_DURATIONS;
  protected readonly renewing = this._facade.renewing;
  protected readonly sourceName = this._facade.sourceName;
  protected readonly renewNotice = this._facade.renewNotice;
  protected readonly missingSource = this._facade.missingSource;
  protected readonly source = this._facade.source;

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this._facade.submit();
  }

  protected cancel(): void {
    this._facade.cancel();
  }

  protected setDuration(duration: OpApiKeyDuration): void {
    this._facade.setDuration(duration);
  }

  protected copySecret(): void {
    void this._facade.copySecret();
  }

  protected finish(): void {
    this._facade.finish();
  }

  protected openDocs(): void {
    this._facade.openPartnerDocs();
  }
}
