import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  WritableSignal,
} from '@angular/core';
import { form, FormRoot, FormField, required, validate } from '@angular/forms/signals';
import { RoleChoice, USER_ROLE } from '@domains/authentication/authentication.models';
import { SirenLookupService } from '@domains/op/siren-lookup.service';
import { AdminUserDetailsFacade } from '@features/admin-user-details/admin-user-details.facade';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { RadioGroupComponent } from '@shared/components/forms/radio/radio-group.component';
import { RadioComponent } from '@shared/components/forms/radio/radio.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { DetailsCardComponent } from '@shared/components/details-card/details-card.component';
import { SirenFieldComponent } from '@shared/components/siren-field/siren-field.component';
import { getMessageError } from '@shared/tools/error-messages';
import { sirenField } from '@shared/tools/signal-async-validators';
import { Tools } from '@shared/tools/tools';

type AddRoleForm = RoleChoice & { cascadeToDescendants: boolean };

@Component({
  selector: 'ipper-add-collectivite-attachment',
  imports: [
    ButtonComponent,
    IconComponent,
    DetailsCardComponent,
    FormRoot,
    FormFieldComponent,
    FieldLabelComponent,
    ErrorMessageComponent,
    SelectInputComponent,
    FormField,
    BadgeComponent,
    RadioComponent,
    RadioGroupComponent,
    TooltipDirective,
    SirenFieldComponent,
  ],
  templateUrl: './add-collectivite-attachment.component.html',
  styleUrl: './add-collectivite-attachment.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddCollectiviteAttachmentComponent {
  private readonly _facade = inject(AdminUserDetailsFacade);
  private readonly _sirenLookup = inject(SirenLookupService);

  protected readonly roleOptions = this._facade.roleOptions;

  protected readonly addModel: WritableSignal<AddRoleForm> = signal({
    opId: '',
    role: USER_ROLE.READER,
    cascadeToDescendants: false,
  });

  private readonly _organisme = this._sirenLookup.getOrganisme(
    () => this.addModel().opId,
  );

  protected readonly childrenCount = computed(
    () => this._organisme()?.children?.length ?? 0,
  );
  protected readonly cascadeAllLabel = computed(
    () =>
      `J'ajoute la collectivité parent et toutes ses collectivités enfants rattachées (${this.childrenCount()})`,
  );
  protected readonly childrenTooltip = computed(() =>
    (this._organisme()?.children ?? [])
      .map((child) => `${child.nom} — ${Tools.formatSiren(child.id)}`)
      .join('<br>'),
  );

  protected readonly addForm = form(
    this.addModel,
    (schemaPath) => {
      required(schemaPath.opId);
      required(schemaPath.role);
      sirenField(schemaPath.opId);
      validate(schemaPath.opId, ({ value }) => {
        const isAlreadyAttached = this._facade.organismeAlreadyAttached(
          Tools.normalizeSiren(value()),
        );
        return isAlreadyAttached
          ? {
              kind: 'alreadyAttached',
              message: getMessageError('ER_034'),
            }
          : null;
      });
    },
    {
      submission: {
        action: async (roleChoice) => {
          const organisme = this._organisme();
          if (organisme) {
            await this._facade.confirmAddUserRole(
              organisme,
              roleChoice.role().value(),
              roleChoice.cascadeToDescendants().value(),
            );
          }
        },
      },
    },
  );

  protected onCancel(): void {
    this._facade.cancelRoleAdd();
  }
}
