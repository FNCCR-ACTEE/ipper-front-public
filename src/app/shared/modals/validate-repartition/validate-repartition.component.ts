import { Component, inject } from '@angular/core';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ModalService } from '../../components/modal/modal.service';

@Component({
  selector: 'ipper-validate-repartition',
  imports: [ButtonComponent],
  templateUrl: './validate-repartition.component.html',
  styleUrl: './validate-repartition.component.less',
})
export class ValidateRepartitionComponent {
  private _modalService = inject(ModalService);

  public close(): void {
    this._modalService.close();
  }
}
