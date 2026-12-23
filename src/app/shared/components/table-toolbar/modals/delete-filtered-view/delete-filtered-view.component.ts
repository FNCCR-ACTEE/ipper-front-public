import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { ModalClose, ModalService } from '@shared/components/modal/modal.service';

@Component({
  selector: 'ipper-delete-filtered-view',
  imports: [ButtonComponent, IconComponent],
  templateUrl: './delete-filtered-view.component.html',
  styleUrl: './delete-filtered-view.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeleteFilteredViewComponent {
  private readonly modalService = inject(ModalService);

  protected cancel(): void {
    this.modalService.close();
  }

  protected confirm(): void {
    const closeValue: ModalClose<boolean> = {
      type: 'close',
      value: true,
    };
    this.modalService.close(closeValue);
  }
}
