import { computed, inject, Signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Dispatcher } from '@ngrx/signals/events';
import { debounceTime, distinctUntilChanged, filter } from 'rxjs';
import { AnalyticsModule } from './analytics.event-names';
import { analyticsEvents } from './analytics.events';

const SETTLE_DELAY_MS = 500;

interface SearchConfig {
  readonly module: AnalyticsModule;
  readonly query: Signal<string>;
  readonly resultCount: Signal<number>;
  readonly isLoading: Signal<boolean>;
}

export function trackSearchNoResult({
  module,
  query,
  resultCount,
  isLoading,
}: SearchConfig): void {
  const dispatcher = inject(Dispatcher);

  const search = computed(() => ({
    query: query().trim(),
    isEmptyResult: resultCount() === 0 && !isLoading(),
  }));

  toObservable(search)
    .pipe(
      debounceTime(SETTLE_DELAY_MS),
      distinctUntilChanged(
        (previous, current) =>
          previous.query === current.query &&
          previous.isEmptyResult === current.isEmptyResult,
      ),
      filter(({ query: term, isEmptyResult }) => term.length > 0 && isEmptyResult),
      takeUntilDestroyed(),
    )
    .subscribe(() =>
      dispatcher.dispatch(analyticsEvents.track({ event: 'search_no_result', module })),
    );
}
