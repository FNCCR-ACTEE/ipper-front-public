import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ModalService } from '@shared/components/modal/modal.service';

export interface CellErrorModalData {
  fieldLabel: string;
}

function isCellErrorModalData(data: unknown): data is CellErrorModalData {
  return typeof data === 'object' && data !== null && 'fieldLabel' in data;
}

@Component({
  selector: 'ipper-cell-error-modal',
  imports: [ButtonDirective],
  templateUrl: './cell-error-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CellErrorModalComponent {
  private readonly _modalService = inject(ModalService);

  protected readonly fieldLabel = computed(() => {
    const data = this._modalService.data();
    return isCellErrorModalData(data) ? data.fieldLabel : '';
  });

  protected close(): void {
    this._modalService.close({ type: 'close' });
  }
}
