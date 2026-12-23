import { computed, inject, Injectable, Signal } from '@angular/core';
import {
  ActivitiesListParams,
  AuditActivity,
} from '@domains/admin/activities/activities.models';
import { ActivitiesStore } from '@domains/admin/activities/activities.store';
import { AuditType } from '@domains/admin/admin.models';
import { HttpLog, HttpLogsListParams } from '@domains/admin/http-logs/http-logs.models';
import { HttpLogsStore } from '@domains/admin/http-logs/http-logs.store';
import { SqlLog, SqlLogsListParams } from '@domains/admin/sql-logs/sql-logs.models';
import { SqlLogsStore } from '@domains/admin/sql-logs/sql-logs.store';

/**
 * Unified facade for all audit types orchestration
 * Coordinates between domain stores and provides business logic
 *
 * Reference: features/vehicules/vehicules.facade.ts for orchestration pattern
 */
@Injectable()
export class AuditsFacade {
  // Inject all 3 domain stores
  private readonly _activitiesStore = inject(ActivitiesStore);
  private readonly _httpLogsStore = inject(HttpLogsStore);
  private readonly _sqlLogsStore = inject(SqlLogsStore);

  // ============================================================================
  // Public Signals
  // ============================================================================

  /**
   * Activities signals
   */
  readonly activities: Signal<readonly AuditActivity[]> = this._activitiesStore
    .entities as Signal<readonly AuditActivity[]>;
  readonly activitiesLoading: Signal<boolean> = this._activitiesStore.isLoading;
  readonly activitiesError: Signal<unknown> = this._activitiesStore.error;

  /**
   * HTTP logs signals
   */
  readonly httpLogs: Signal<readonly HttpLog[]> = this._httpLogsStore.entities as Signal<
    readonly HttpLog[]
  >;
  readonly httpLogsLoading: Signal<boolean> = this._httpLogsStore.isLoading;
  readonly httpLogsError: Signal<unknown> = this._httpLogsStore.error;

  /**
   * SQL logs signals
   */
  readonly sqlLogs: Signal<readonly SqlLog[]> = this._sqlLogsStore.entities as Signal<
    readonly SqlLog[]
  >;
  readonly sqlLogsLoading: Signal<boolean> = this._sqlLogsStore.isLoading;
  readonly sqlLogsError: Signal<unknown> = this._sqlLogsStore.error;

  // ============================================================================
  // Computed Values (Business Logic)
  // ============================================================================

  /**
   * Checks if activities list is empty
   */
  readonly hasActivities = computed(() => this.activities().length > 0);
  readonly activitiesIsEmpty = computed(
    () => !this.activitiesLoading() && this.activities().length === 0,
  );

  /**
   * Checks if HTTP logs list is empty
   */
  readonly hasHttpLogs = computed(() => this.httpLogs().length > 0);
  readonly httpLogsIsEmpty = computed(
    () => !this.httpLogsLoading() && this.httpLogs().length === 0,
  );

  /**
   * Checks if SQL logs list is empty
   */
  readonly hasSqlLogs = computed(() => this.sqlLogs().length > 0);
  readonly sqlLogsIsEmpty = computed(
    () => !this.sqlLogsLoading() && this.sqlLogs().length === 0,
  );

  // ============================================================================
  // Activities Operations
  // ============================================================================

  /**
   * Updates activities filters with validation
   */
  async updateActivitiesFilters(filters: Partial<ActivitiesListParams>): Promise<void> {
    // Business logic: Validate date range
    if (filters.start_date && filters.end_date) {
      const start = new Date(filters.start_date);
      const end = new Date(filters.end_date);

      if (start > end) {
        console.error('[AuditsFacade] Invalid date range: start_date > end_date');
        return;
      }
    }

    this._activitiesStore.updateFilters(filters);
  }

  /**
   * Resets activities filters
   */
  resetActivitiesFilters(): void {
    this._activitiesStore.resetFilters();
  }

  /**
   * Reloads activities data
   */
  reloadActivities(): void {
    this._activitiesStore.reload();
  }

  // ============================================================================
  // HTTP Logs Operations
  // ============================================================================

  /**
   * Updates HTTP logs filters with validation
   */
  async updateHttpLogsFilters(filters: Partial<HttpLogsListParams>): Promise<void> {
    // Business logic: Validate date range
    if (filters.start_date && filters.end_date) {
      const start = new Date(filters.start_date);
      const end = new Date(filters.end_date);

      if (start > end) {
        console.error('[AuditsFacade] Invalid date range: start_date > end_date');
        return;
      }
    }

    // Business logic: Validate status code range
    if (filters.status_code && (filters.status_code < 100 || filters.status_code > 599)) {
      console.error('[AuditsFacade] Invalid status code:', filters.status_code);
      return;
    }

    this._httpLogsStore.updateFilters(filters);
  }

  /**
   * Resets HTTP logs filters
   */
  resetHttpLogsFilters(): void {
    this._httpLogsStore.resetFilters();
  }

  /**
   * Reloads HTTP logs data
   */
  reloadHttpLogs(): void {
    this._httpLogsStore.reload();
  }

  /**
   * Deletes old HTTP logs
   */
  async deleteOldHttpLogs(retentionDays: number): Promise<void> {
    try {
      await this._httpLogsStore.deleteOldHttpLogs(retentionDays);
      console.log(`[AuditsFacade] Deleted HTTP logs older than ${retentionDays} days`);
    } catch (error) {
      console.error('[AuditsFacade] Failed to delete old HTTP logs:', error);
      throw error;
    }
  }

  // ============================================================================
  // SQL Logs Operations
  // ============================================================================

  /**
   * Updates SQL logs filters with validation
   */
  async updateSqlLogsFilters(filters: Partial<SqlLogsListParams>): Promise<void> {
    // Business logic: Validate date range
    if (filters.start_date && filters.end_date) {
      const start = new Date(filters.start_date);
      const end = new Date(filters.end_date);

      if (start > end) {
        console.error('[AuditsFacade] Invalid date range: start_date > end_date');
        return;
      }
    }

    this._sqlLogsStore.updateFilters(filters);
  }

  /**
   * Resets SQL logs filters
   */
  resetSqlLogsFilters(): void {
    this._sqlLogsStore.resetFilters();
  }

  /**
   * Reloads SQL logs data
   */
  reloadSqlLogs(): void {
    this._sqlLogsStore.reload();
  }

  /**
   * Deletes old SQL logs
   */
  async deleteOldSqlLogs(retentionDays: number): Promise<void> {
    try {
      await this._sqlLogsStore.deleteOldSqlLogs(retentionDays);
      console.log(`[AuditsFacade] Deleted SQL logs older than ${retentionDays} days`);
    } catch (error) {
      console.error('[AuditsFacade] Failed to delete old SQL logs:', error);
      throw error;
    }
  }

  // ============================================================================
  // Preview Operations (Before deletion)
  // ============================================================================

  /**
   * Previews HTTP logs cleanup by counting logs that would be deleted
   */
  async previewHttpLogsCleanup(retentionDays: number): Promise<number> {
    return await this._httpLogsStore.previewCleanup(retentionDays);
  }

  /**
   * Previews SQL logs cleanup by counting logs that would be deleted
   */
  async previewSqlLogsCleanup(retentionDays: number): Promise<number> {
    return await this._sqlLogsStore.previewCleanup(retentionDays);
  }

  /**
   * Calculates retention date from days (utility for preview)
   * If retentionDays is 0, returns current date (all logs deleted)
   */
  calculateRetentionDate(retentionDays: number): Date {
    const date = new Date();
    if (retentionDays === 0) {
      return date;
    }
    date.setDate(date.getDate() - retentionDays);
    return date;
  }

  // ============================================================================
  // Unified Operations (Business Logic Orchestration)
  // ============================================================================

  /**
   * Reloads all audit types
   */
  reloadAll(): void {
    this.reloadActivities();
    this.reloadHttpLogs();
    this.reloadSqlLogs();
  }

  /**
   * Deletes old logs for specific audit type
   */
  async deleteOldLogs(auditType: AuditType, retentionDays: number): Promise<void> {
    switch (auditType) {
      case 'activities':
        throw new Error("La suppression des logs d'activité n'est pas autorisée");
      case 'http-logs':
        await this.deleteOldHttpLogs(retentionDays);
        break;
      case 'sql-logs':
        await this.deleteOldSqlLogs(retentionDays);
        break;
    }
  }

  /**
   * Previews cleanup for specific audit type
   */
  async previewCleanup(auditType: AuditType, retentionDays: number): Promise<number> {
    switch (auditType) {
      case 'activities':
        throw new Error("La suppression des logs d'activité n'est pas autorisée");
      case 'http-logs':
        return await this.previewHttpLogsCleanup(retentionDays);
      case 'sql-logs':
        return await this.previewSqlLogsCleanup(retentionDays);
    }
  }
}
