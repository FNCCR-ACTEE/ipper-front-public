import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { CheckboxComponent } from '@shared/components/forms/checkbox/checkbox.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ModalStepperComponent } from '@shared/components/modal-stepper/modal-stepper.component';

import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ModalService } from '../../components/modal/modal.service';

@Component({
  selector: 'ipper-tutoriel-rnb',
  imports: [
    ReactiveFormsModule,
    BadgeComponent,
    IconComponent,
    ModalStepperComponent,
    ButtonComponent,
    FieldLabelComponent,
    CheckboxComponent,
  ],
  templateUrl: './tutoriel-rnb.component.html',
  styleUrl: './tutoriel-rnb.component.less',
})
export class TutorielRnbComponent {
  private _modalService = inject(ModalService);
  public readonly step = signal<number>(1);
  public readonly hideForever = new FormControl(false);

  public goToPreviousSlide(): void {
    if (this.step() > 1) {
      this.step.set(this.step() - 1);
    }
  }

  public goToNextSlide(): void {
    if (this.step() < 3) {
      this.step.set(this.step() + 1);
    }
  }

  public close(): void {
    if (this.hideForever.value === true) {
      window.localStorage.setItem('tuto-rnb', 'true');
    }
    this._modalService.close();
  }
}
