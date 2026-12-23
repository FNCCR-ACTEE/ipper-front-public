import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ModalService } from '@shared/components/modal/modal.service';

@Component({
  selector: 'ipper-confirm-ongoing-localisation',
  imports: [ButtonDirective, IconComponent],
  templateUrl: './confirm-ongoing-localisation.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmOngoingLocalisationComponent {
  private readonly _modalService = inject(ModalService);

  protected stay(): void {
    this._modalService.close({ type: 'close', value: false });
  }

  protected confirmSwitch(): void {
    this._modalService.close({ type: 'close', value: true });
  }
}
