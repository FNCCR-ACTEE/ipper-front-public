import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { ChipComponent } from '@shared/components/forms/chips-input/chip/chip.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import {
  API_KEY_DURATION,
  API_KEY_FORM_MODE,
  API_KEY_PORTEE,
  ApiKeyDuration,
  ApiKeyPortee,
} from '@domains/admin/cles-api/form/create-api-key.model';
import { OpSearchHit } from '@domains/op/op.models';
import { CreateApiKeyFormService } from '@domains/admin/cles-api/form/create-api-key.service';
import { ClesApiCreationFacade } from '../../cles-api-creation.facade';

@Component({
  selector: 'ipper-cles-api-creation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [CreateApiKeyFormService, ClesApiCreationFacade],
  imports: [
    FormRoot,
    FormField,
    FormFieldComponent,
    FieldLabelComponent,
    InputComponent,
    CheckboxComponent,
    ErrorMessageComponent,
    BadgeComponent,
    ChipComponent,
    ButtonDirective,
    IconComponent,
  ],
  templateUrl: './cles-api-creation.component.html',
  styleUrl: './cles-api-creation.component.less',
})
export class ClesApiCreationComponent {
  private readonly _facade = inject(ClesApiCreationFacade);

  protected readonly form = this._facade.form;
  protected readonly canComment = this._facade.canComment;
  protected readonly query = this._facade.query;
  protected readonly results = this._facade.results;
  protected readonly searching = this._facade.searching;
  protected readonly searchFailed = this._facade.searchFailed;
  protected readonly saving = this._facade.saving;
  protected readonly error = this._facade.error;
  protected readonly created = this._facade.created;
  protected readonly saved = this._facade.saved;
  protected readonly copied = this._facade.copied;
  protected readonly copyError = this._facade.copyError;
  protected readonly isEdit = this._facade.mode === API_KEY_FORM_MODE.EDIT;
  protected readonly isRenew = this._facade.mode === API_KEY_FORM_MODE.RENEW;
  protected readonly sourceName = this._facade.sourceName;
  protected readonly sourceStatus = this._facade.sourceStatus;
  protected readonly sourceStatusLabel = this._facade.sourceStatusLabel;
  protected readonly expiryNotice = this._facade.expiryNotice;
  protected readonly pendingKey = this._facade.pendingKey;
  protected readonly missingKey = this._facade.missingKey;
  protected readonly heading = this.isRenew
    ? 'Renouveler une clé interne'
    : 'Créer une clé interne';
  protected readonly statusColor = computed(() => {
    const status = this._facade.sourceStatus();
    if (status === 'expired') {
      return 'light-yellow';
    }
    if (status === 'revoked') {
      return 'light-grey';
    }
    return 'light-green';
  });
  protected readonly allPortee = API_KEY_PORTEE.ALL;
  protected readonly selectedPortee = API_KEY_PORTEE.SELECTED;
  protected readonly durations: readonly { value: ApiKeyDuration; label: string }[] = [
    { value: API_KEY_DURATION.MONTHS_3, label: '3 mois' },
    { value: API_KEY_DURATION.MONTHS_6, label: '6 mois' },
    { value: API_KEY_DURATION.MONTHS_12, label: '12 mois' },
    { value: API_KEY_DURATION.NONE, label: 'Sans expiration' },
  ];

  protected setPortee(portee: ApiKeyPortee): void {
    this._facade.setPortee(portee);
  }

  protected setDuration(duration: ApiKeyDuration): void {
    this._facade.setDuration(duration);
  }

  protected onQuery(query: string): void {
    this._facade.setQuery(query);
  }

  protected selectOrganisme(organisme: OpSearchHit): void {
    this._facade.selectOrganisme(organisme);
  }

  protected removeOrganisme(siren: string): void {
    this._facade.removeOrganisme(siren);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this._facade.submit();
  }

  protected cancel(): void {
    this._facade.cancel();
  }

  protected copySecret(): void {
    void this._facade.copySecret();
  }

  protected finish(): void {
    this._facade.finish();
  }
}
