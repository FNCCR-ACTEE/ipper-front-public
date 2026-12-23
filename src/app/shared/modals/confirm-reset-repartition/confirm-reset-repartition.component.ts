import { Component, inject } from '@angular/core';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ModalClose, ModalService } from '../../components/modal/modal.service';

@Component({
  selector: 'ipper-confirm-reset-repartition',
  imports: [ButtonComponent],
  templateUrl: './confirm-reset-repartition.component.html',
  styleUrl: './confirm-reset-repartition.component.less',
})
export class ConfirmResetRepartitionComponent {
  private _modalService = inject(ModalService);

  public close(): void {
    this._modalService.close();
  }

  public confirm(): void {
    const closeValue: ModalClose<boolean> = {
      type: 'close',
      value: true,
    };
    this._modalService.close(closeValue);
  }
}
