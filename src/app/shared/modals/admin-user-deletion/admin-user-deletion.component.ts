import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';

import { ModalClose, ModalService } from '@shared/components/modal/modal.service';

@Component({
  selector: 'ipper-admin-user-deletion',
  imports: [ButtonComponent],
  templateUrl: './admin-user-deletion.component.html',
  styleUrl: './admin-user-deletion.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUserDeletionComponent {
  private readonly _modal = inject(ModalService);

  protected close(): void {
    this._modal.close();
  }

  protected confirmDelete(): void {
    const closeValue: ModalClose<boolean> = {
      type: 'close',
      value: true,
    };
    this._modal.close(closeValue);
  }
}
