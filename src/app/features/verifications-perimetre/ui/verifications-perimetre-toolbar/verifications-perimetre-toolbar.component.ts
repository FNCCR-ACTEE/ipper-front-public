import { BadgeComponent } from '@shared/components/badge/badge.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  DEFAULT_ORDER_DIRECTION,
  VERIFICATION_STATUT_OPTIONS,
  VerificationStatutOption,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { VerificationsPerimetreFacade } from '../../verifications-perimetre.facade';
import {
  ALL_STATUTS_FILTER_VALUE,
  ORDER_DIRECTION_OPTIONS,
  StatutFilterOption,
} from '../../verifications-perimetre.model';

@Component({
  selector: 'ipper-verifications-perimetre-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IconComponent,
    BadgeComponent,
    SelectInputComponent,
    FieldLabelComponent,
    FormFieldComponent,
  ],
  templateUrl: './verifications-perimetre-toolbar.component.html',
  styleUrl: './verifications-perimetre-toolbar.component.less',
})
export class VerificationsPerimetreToolbarComponent {
  private readonly _facade = inject(VerificationsPerimetreFacade);

  protected readonly total = this._facade.total;
  protected readonly statusFilter = this._facade.statusFilter;
  protected readonly statutFilterOptions = this._facade.statutFilterOptions;
  protected readonly orderDirection = this._facade.orderDirection;

  protected get ORDER_DIRECTION_OPTIONS() {
    return ORDER_DIRECTION_OPTIONS;
  }

  protected get ALL_STATUTS_FILTER_VALUE() {
    return ALL_STATUTS_FILTER_VALUE;
  }

  protected onStatutFilterChange(value: string | number | null): void {
    const statut = VERIFICATION_STATUT_OPTIONS.find(
      (option) => option.value === value,
    )?.value;
    this._facade.setStatusFilter(statut ?? null);
  }

  protected onOrderDirectionChange(value: string | number | null): void {
    const direction = ORDER_DIRECTION_OPTIONS.find(
      (option) => option.value === value,
    )?.value;
    this._facade.setOrderDirection(direction ?? DEFAULT_ORDER_DIRECTION);
  }

  protected isStatutOption(
    option: StatutFilterOption | undefined,
  ): option is VerificationStatutOption {
    return !!option && option.value !== ALL_STATUTS_FILTER_VALUE;
  }
}
