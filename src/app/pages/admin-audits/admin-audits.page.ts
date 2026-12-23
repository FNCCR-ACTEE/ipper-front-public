/**
 * Page principale des audits avec navigation par onglets
 */

import { Component, signal } from '@angular/core';

import { PageHeaderComponent } from '@shared/components/page-header/page-header.component';
import { ActivitiesListComponent } from '@features/admin-audits/ui/activities/activities-list.component';
import { HttpLogsListComponent } from '@features/admin-audits/ui/http-logs/http-logs-list.component';
import { SqlLogsListComponent } from '@features/admin-audits/ui/sql-logs/sql-logs-list.component';
import { LogManagementComponent } from '@features/admin-audits/ui/log-management/log-management.component';
import { AuditsFacade } from '@features/admin-audits/audits.facade';
import { ActivitiesStore } from '@domains/admin/activities/activities.store';
import { HttpLogsStore } from '@domains/admin/http-logs/http-logs.store';
import { SqlLogsStore } from '@domains/admin/sql-logs/sql-logs.store';

type AuditTab = 'activities' | 'http-logs' | 'sql-logs' | 'log-management';

@Component({
  selector: 'ipper-audits',
  imports: [
    PageHeaderComponent,
    ActivitiesListComponent,
    HttpLogsListComponent,
    SqlLogsListComponent,
    LogManagementComponent,
  ],
  providers: [AuditsFacade, ActivitiesStore, HttpLogsStore, SqlLogsStore],
  templateUrl: './admin-audits.page.html',
  styleUrl: './admin-audits.page.less',
})
export class AuditsPage {
  protected readonly selectedTab = signal<AuditTab>('activities');

  selectTab(tab: AuditTab) {
    this.selectedTab.set(tab);
  }
}
