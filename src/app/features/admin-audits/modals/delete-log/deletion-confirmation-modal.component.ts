/**
 * Modal de confirmation pour la suppression de logs
 */

import { Component, output, input } from '@angular/core';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'ipper-deletion-confirmation-modal',
  imports: [DatePipe],
  templateUrl: './deletion-confirmation-modal.component.html',
  styleUrl: './deletion-confirmation-modal.component.less',
})
export class DeletionConfirmationModalComponent {
  readonly isOpen = input.required<boolean>();
  readonly logTypeLabel = input.required<string>();
  readonly retentionDate = input.required<Date>();
  readonly retentionDays = input.required<number>();
  readonly logsCount = input<number | null>(null);

  readonly confirm = output<void>();
  readonly cancelled = output<void>();

  onConfirm(): void {
    this.confirm.emit();
  }

  onCancel(): void {
    this.cancelled.emit();
  }
}
