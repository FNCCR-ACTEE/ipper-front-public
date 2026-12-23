import { inject, Injectable } from '@angular/core';
import {
  formatSiteHistoryValues,
  getSiteHistoryFieldChanges,
  getSiteHistoryValueChanges,
} from '@domains/sites/site-history.utils';
import { SiteHistoryActivity } from '@domains/sites/site-history.models';
import { SiteHistoryStore } from './site-history.store';

@Injectable()
export class SiteHistoryFacade {
  private readonly _store = inject(SiteHistoryStore);

  public readonly selectedSite = this._store.selectedSite;
  public readonly activities = this._store.activities;
  public readonly isLoading = this._store.isLoading;
  public readonly error = this._store.error;
  public readonly groupedActivities = this._store.groupedActivities;
  public readonly hasActivities = this._store.hasActivities;

  public isDateExpanded(dateKey: string): boolean {
    return this._store.isDateExpanded(dateKey);
  }

  public toggleDateGroup(dateKey: string): void {
    this._store.toggleDateGroup(dateKey);
  }
  public formatHistoryValues(values: Record<string, unknown> | undefined): string | null {
    return formatSiteHistoryValues(values, this._store.pdlHistoryContext());
  }

  public getHistoryValueChanges(activity: SiteHistoryActivity) {
    return getSiteHistoryValueChanges(activity, this._store.pdlHistoryContext());
  }

  public getHistoryFieldChanges(activity: SiteHistoryActivity) {
    return getSiteHistoryFieldChanges(activity, this._store.pdlHistoryContext());
  }
}
