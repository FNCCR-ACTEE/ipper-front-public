import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ModalClose, ModalService } from '@shared/components/modal/modal.service';

@Component({
  selector: 'ipper-revoke-authorization-modal',
  imports: [ButtonDirective, IconComponent],
  templateUrl: './revoke-authorization-modal.component.html',
  styleUrl: './revoke-authorization-modal.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RevokeAuthorizationModalComponent {
  private readonly _modalService = inject(ModalService);

  protected cancel(): void {
    this._modalService.close();
  }

  protected confirm(): void {
    const closeValue: ModalClose<boolean> = { type: 'close', value: true };
    this._modalService.close(closeValue);
  }
}
