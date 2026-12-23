/**
 * Composant de gestion des logs (suppression)
 */

import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { AuditsFacade } from '@features/admin-audits/audits.facade';
import { AuditType, LogTypeOption } from '@domains/admin/admin.models';
import { DeletionConfirmationModalComponent } from '../../modals/delete-log/deletion-confirmation-modal.component';

@Component({
  selector: 'ipper-log-management',
  imports: [ReactiveFormsModule, DatePipe, DeletionConfirmationModalComponent],
  templateUrl: './log-management.component.html',
  styleUrl: './log-management.component.less',
})
export class LogManagementComponent {
  private readonly fb = inject(FormBuilder);
  private readonly facade = inject(AuditsFacade);

  readonly logTypeOptions: LogTypeOption[] = [
    {
      value: 'http-logs',
      label: 'Logs HTTP',
      description: 'Requêtes HTTP entrantes et leurs réponses',
    },
    {
      value: 'sql-logs',
      label: 'Logs SQL',
      description: 'Requêtes SQL exécutées sur la base de données',
    },
  ];

  readonly deletionForm = this.fb.nonNullable.group({
    logType: ['http-logs' as AuditType, Validators.required],
    retentionDays: [30, [Validators.required, Validators.min(0), Validators.max(365)]],
  });

  readonly isDeleting = signal(false);
  readonly isLoadingPreview = signal(false);
  readonly previewCount = signal<number | null>(null);
  readonly lastDeletionResult = signal<{
    deleted_count: number;
    retention_date: string;
    retention_days: number;
  } | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly showConfirmation = signal(false);

  readonly currentLogType = signal<AuditType>('http-logs');
  readonly currentRetentionDays = signal<number>(30);

  readonly selectedLogTypeDescription = computed(() => {
    const logType = this.currentLogType();
    const option = this.logTypeOptions.find((opt) => opt.value === logType);
    return option?.description ?? '';
  });

  readonly selectedLogTypeLabel = computed(() => {
    const logType = this.currentLogType();
    const option = this.logTypeOptions.find((opt) => opt.value === logType);
    return option?.label ?? '';
  });

  readonly retentionDate = computed(() => {
    const days = this.currentRetentionDays();
    return this.facade.calculateRetentionDate(days);
  });

  constructor() {
    // Synchroniser les signaux avec les valeurs du formulaire
    this.deletionForm.get('logType')?.valueChanges.subscribe((value) => {
      this.currentLogType.set(value);
    });

    this.deletionForm.get('retentionDays')?.valueChanges.subscribe((value) => {
      if (value !== null && value !== undefined) {
        this.currentRetentionDays.set(value);
      }
    });
  }

  onDeleteClick(): void {
    if (this.deletionForm.invalid) {
      return;
    }

    const formValue = this.deletionForm.getRawValue();
    this.isLoadingPreview.set(true);
    this.errorMessage.set(null);

    // Appeler le preview pour obtenir le nombre de logs à supprimer
    this.facade
      .previewCleanup(formValue.logType, formValue.retentionDays)
      .then((count) => {
        this.previewCount.set(count);
        this.isLoadingPreview.set(false);
        this.showConfirmation.set(true);
      })
      .catch((error) => {
        console.error('Erreur preview:', error);
        // En cas d'erreur (permissions, etc.), on affiche quand même la modal
        // mais sans le nombre de logs
        this.previewCount.set(null);
        this.isLoadingPreview.set(false);
        this.showConfirmation.set(true);
      });
  }

  async confirmDeletion(): Promise<void> {
    const formValue = this.deletionForm.getRawValue();
    this.isDeleting.set(true);
    this.errorMessage.set(null);
    this.showConfirmation.set(false);

    try {
      await this.facade.deleteOldLogs(formValue.logType, formValue.retentionDays);

      // Set success result (simplified - we don't have the full result object anymore)
      this.lastDeletionResult.set({
        deleted_count: this.previewCount() || 0,
        retention_date: this.retentionDate().toISOString(),
        retention_days: formValue.retentionDays,
      });
      this.isDeleting.set(false);
    } catch (error) {
      const errorDetail =
        error instanceof Error
          ? error.message
          : (error as { error?: { detail?: string } })?.error?.detail;
      this.errorMessage.set(
        errorDetail || 'Une erreur est survenue lors de la suppression des logs',
      );
      this.isDeleting.set(false);
    }
  }

  cancelDeletion(): void {
    this.showConfirmation.set(false);
  }
}
