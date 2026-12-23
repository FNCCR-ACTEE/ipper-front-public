import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { LoaderComponent } from '@shared/components/loader/loader.component';
import { EmptyContainerIconComponent } from '@shared/components/empty-container-icon/empty-container-icon.component';
import { AdminTasksFacade } from '@features/admin-tasks/admin-tasks.facade';
import { AdminTasksStore } from '@features/admin-tasks/admin-tasks.store';
import {
  AdminTaskRun,
  AdminTaskRunStatus,
} from '@domains/admin/task-runs/task-runs.models';

/** En-têtes de la table des exécutions de tâches. */
const TABLE_HEADERS: ActeeDataTableHeaderConfiguration[] = [
  { title: 'Tâche' },
  { title: 'Statut' },
  { title: 'Déclenchée par' },
  { title: 'Déclenchée le' },
  { title: 'Terminée le' },
  { title: '' },
];

@Component({
  selector: 'ipper-admin-tasks',
  imports: [
    PageHeaderComponent,
    LoaderComponent,
    EmptyContainerIconComponent,
    ActeeDataTableComponent,
    BadgeComponent,
    ButtonDirective,
    IconComponent,
    InfoboxComponent,
    DatePipe,
  ],
  providers: [AdminTasksFacade, AdminTasksStore],
  templateUrl: './admin-tasks.component.html',
  styleUrl: './admin-tasks.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminTasksComponent {
  protected readonly _facade = inject(AdminTasksFacade);

  protected readonly dataTable = this._facade.dataTable;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly isEmpty = this._facade.isEmpty;
  protected readonly tableHeaders = TABLE_HEADERS;

  protected triggerRecompute(): void {
    this._facade.triggerRecompute();
  }

  protected reload(): void {
    this._facade.reload();
  }

  protected toggleExpand(runId: string): void {
    this._facade.toggleExpand(runId);
  }

  protected statusLabel(status: AdminTaskRunStatus): string {
    return this._facade.statusLabel(status);
  }

  protected statusBadgeColor(
    status: AdminTaskRunStatus,
  ): 'info' | 'warning' | 'success' | 'error' {
    return this._facade.statusBadgeColor(status);
  }

  protected triggeredByLabel(run: AdminTaskRun): string {
    return this._facade.triggeredByLabel(run);
  }

  protected formatResult(result: Record<string, unknown> | null): string {
    if (!result) return '—';
    return JSON.stringify(result, null, 2);
  }
}
