import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { InputModule } from '@shared/components/forms/directives/input';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import {
  INPUT_DATEPICKER_INVALID_DATE_ERROR,
  INPUT_DATEPICKER_INVALID_FORMAT_ERROR,
  InputDatepickerComponent,
} from '@shared/components/forms/input-datepicker/input-datepicker.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import {
  BatimentHpeFormModel,
  NIVEAU_HPE_LABELS,
  NiveauHpe,
} from '@domains/batiment/batiment.model';
import { BatimentHpeIconComponent } from '@shared/components/batiment-hpe-icon/batiment-hpe-icon.component';
import { CapitalizePipe } from '@shared/pipes/capitalize.pipe';
import { ErrorMessagePipe } from '@shared/pipes/error-message.pipe';
import { hasError } from '@shared/tools/form.utils';
import { ONE_DAY_IN_MS } from '@shared/tools/tools';

export const REFERENCE_AUDIT_MAX_LENGTH = 20;

@Component({
  selector: 'ipper-hpe-form',
  imports: [
    ButtonCardComponent,
    ErrorMessageComponent,
    FieldLabelComponent,
    FormFieldComponent,
    IconComponent,
    InputDatepickerComponent,
    InputModule,
    TooltipDirective,
    BatimentHpeIconComponent,
    CapitalizePipe,
    ErrorMessagePipe,
    FormField,
  ],
  templateUrl: './hpe-form.component.html',
  styleUrl: './hpe-form.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HpeFormComponent {
  // 3 sous-champs plutôt qu'un FieldTree parent unique : FieldTree est invariant,
  // un FieldTree<BatimentFormModel> n'est donc pas assignable à FieldTree<BatimentHpeFormModel>.
  public readonly niveauHpeField = input.required<FieldTree<NiveauHpe>>();
  public readonly niveauHpeEnCoursField =
    input.required<FieldTree<BatimentHpeFormModel['niveauHpeEnCours']>>();
  public readonly niveauHpeAtteintField =
    input.required<FieldTree<BatimentHpeFormModel['niveauHpeAtteint']>>();
  public readonly stackedCards = input(false, { transform: booleanAttribute });

  protected readonly NiveauHpe = NiveauHpe;
  protected readonly NIVEAU_HPE_LABELS = NIVEAU_HPE_LABELS;
  protected readonly INPUT_DATEPICKER_INVALID_FORMAT_ERROR =
    INPUT_DATEPICKER_INVALID_FORMAT_ERROR;
  protected readonly INPUT_DATEPICKER_INVALID_DATE_ERROR =
    INPUT_DATEPICKER_INVALID_DATE_ERROR;
  protected readonly hasError = hasError;
  protected readonly today = new Date();

  protected readonly niveauHpe = computed(() => this.niveauHpeField()().value());

  protected readonly dateRealisationAuditMin = computed(() => {
    const dateRealisationAudit = this.niveauHpeEnCoursField()
      .dateRealisationAudit()
      .value();

    if (!dateRealisationAudit) {
      return null;
    }

    return new Date(dateRealisationAudit.getTime() + ONE_DAY_IN_MS);
  });

  protected selectNiveau(niveau: NiveauHpe): void {
    this.niveauHpeField()().value.set(niveau);
  }
}
