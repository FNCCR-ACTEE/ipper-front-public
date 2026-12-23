import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ModalService } from '../../components/modal/modal.service';

export interface ConfirmDeleteManualEntryData {
  periodeLabel: string;
}

function isConfirmDeleteManualEntryData(
  data: unknown,
): data is ConfirmDeleteManualEntryData {
  return typeof data === 'object' && data !== null && 'periodeLabel' in data;
}

@Component({
  selector: 'ipper-confirm-delete-manual-entry',
  imports: [ButtonDirective],
  templateUrl: './confirm-delete-manual-entry.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDeleteManualEntryComponent {
  private readonly _modalService = inject(ModalService);

  protected readonly periodeLabel = computed(() => {
    const data = this._modalService.data();
    return isConfirmDeleteManualEntryData(data) ? data.periodeLabel : '';
  });

  protected close(value: boolean): void {
    this._modalService.close({ type: 'close', value });
  }
}
