import { Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Events } from '@ngrx/signals/events';
import { Subscription } from 'rxjs';
import { AnalyticsEventPayload, analyticsEvents } from './analytics.events';
import { trackSearchNoResult } from './track-search';

describe('trackSearchNoResult', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  let trackedPayloads: AnalyticsEventPayload[];
  let subscription: Subscription;
  let query: ReturnType<typeof signal<string>>;
  let resultCount: ReturnType<typeof signal<number>>;
  let isLoading: ReturnType<typeof signal<boolean>>;

  const SETTLED = 600;

  function startTracking(): void {
    runInInjectionContext(TestBed.inject(Injector), () =>
      trackSearchNoResult({
        module: 'sitesBatiments',
        query,
        resultCount,
        isLoading,
      }),
    );
  }

  function search(term: string, results: number): void {
    query.set(term);
    resultCount.set(results);
  }

  beforeEach(() => {
    TestBed.configureTestingModule({});

    query = signal('');
    resultCount = signal(10);
    isLoading = signal(false);

    trackedPayloads = [];
    subscription = TestBed.inject(Events)
      .on(analyticsEvents.track)
      .subscribe(({ payload }) => trackedPayloads.push(payload));
  });

  afterEach(() => {
    subscription.unsubscribe();
  });

  it('should track a search that returns nothing', async () => {
    startTracking();

    search('mairie de nulle part', 0);
    await vi.advanceTimersByTimeAsync(SETTLED);

    expect(trackedPayloads).toEqual([
      { event: 'search_no_result', module: 'sitesBatiments' },
    ]);
  });

  it('should not track a search that returns results', async () => {
    startTracking();

    search('mairie', 3);
    await vi.advanceTimersByTimeAsync(SETTLED);

    expect(trackedPayloads).toEqual([]);
  });

  it('should not track an empty query', async () => {
    startTracking();

    search('   ', 0);
    await vi.advanceTimersByTimeAsync(SETTLED);

    expect(trackedPayloads).toEqual([]);
  });

  it('should not track a list that is still loading', async () => {
    startTracking();
    isLoading.set(true);

    search('mairie', 0);
    await vi.advanceTimersByTimeAsync(SETTLED);

    expect(trackedPayloads).toEqual([]);
  });

  it('should count one search while the user is still typing', async () => {
    startTracking();

    search('ma', 0);
    await vi.advanceTimersByTimeAsync(100);
    search('mai', 0);
    await vi.advanceTimersByTimeAsync(100);
    search('mairie', 0);
    await vi.advanceTimersByTimeAsync(SETTLED);

    expect(trackedPayloads.length).toBe(1);
  });

  it('should track again when the user retries the same failing term', async () => {
    startTracking();

    search('mairie', 0);
    await vi.advanceTimersByTimeAsync(SETTLED);
    search('', 10);
    await vi.advanceTimersByTimeAsync(SETTLED);
    search('mairie', 0);
    await vi.advanceTimersByTimeAsync(SETTLED);

    expect(trackedPayloads.length).toBe(2);
  });

  it('should track once when a search stops returning results', async () => {
    startTracking();

    search('mairie', 3);
    await vi.advanceTimersByTimeAsync(SETTLED);
    resultCount.set(0);
    await vi.advanceTimersByTimeAsync(SETTLED);

    expect(trackedPayloads.length).toBe(1);
  });
});
