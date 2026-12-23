import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ModalClose, ModalService } from '@shared/components/modal/modal.service';
import { ParcelleDeletionImpact } from '../../reconfiguration-parcelles.models';

@Component({
  selector: 'ipper-confirm-remove-parcelle',
  imports: [
    BadgeComponent,
    ButtonDirective,
    CheckboxComponent,
    FormField,
    IconComponent,
    FieldLabelComponent,
  ],
  templateUrl: './confirm-remove-parcelle.component.html',
  styleUrl: './confirm-remove-parcelle.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmRemoveParcelleComponent {
  private readonly _modalService = inject(ModalService);

  protected readonly impact = computed(
    () => this._modalService.data() as ParcelleDeletionImpact,
  );
  protected readonly batimentsCount = computed(() => this.impact().batiments.length);

  protected readonly acknowledged = signal(false);
  protected readonly form = form(this.acknowledged, (schema) => {
    required(schema);
  });

  protected close(): void {
    this._modalService.close();
  }

  protected confirm(): void {
    const closeValue: ModalClose<boolean> = { type: 'close', value: true };
    this._modalService.close(closeValue);
  }
}
