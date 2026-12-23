import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Dispatcher } from '@ngrx/signals/events';
import { ApiBaseService } from '@core/services/api-base.service';
import { featureFlagStateEvents } from '@domains/admin/feature-flags/feature-flag-states.events';
import { FEATURE_FLAGS_REFRESH_INTERVAL_MS } from './feature-flags.store';
import { FeatureFlagsStore } from './feature-flags.store';

const configUrl = ApiBaseService.buildApiUrl('config');

describe('FeatureFlagsStore', () => {
  let httpTesting: HttpTestingController;

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), FeatureFlagsStore],
    });
    httpTesting = TestBed.inject(HttpTestingController);
    return TestBed.inject(FeatureFlagsStore);
  };

  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

  const setVisibility = (state: DocumentVisibilityState) => {
    Object.defineProperty(document, 'visibilityState', {
      value: state,
      configurable: true,
    });
  };

  const flushConfig = async (featureFlags: string[]) => {
    TestBed.tick();
    httpTesting.expectOne(configUrl).flush({ featureFlags });
    await whenStable();
  };

  afterEach(() => {
    httpTesting.verify();
    vi.useRealTimers();
    setVisibility('visible');
  });

  it('should keep every flag off until the configuration is received', () => {
    // GIVEN the store is injected
    const store = setup();
    TestBed.tick();

    // WHEN the configuration request is still pending
    const request = httpTesting.expectOne(configUrl);

    // THEN every flag is off
    expect(store.isEnabled()('siteTableInlineEdit')).toBe(false);
    request.flush({ featureFlags: [] });
  });

  it('should expose the enabled flags from the public configuration', async () => {
    // GIVEN the backend lists one enabled flag
    const store = setup();

    // WHEN the store is injected
    await flushConfig(['siteTableInlineEdit']);

    // THEN the flag is on
    expect(store.isEnabled()('siteTableInlineEdit')).toBe(true);
  });

  it('should keep the last known flags when a refresh fails', async () => {
    // GIVEN the flags were loaded once
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const store = setup();
    await flushConfig(['siteTableInlineEdit']);

    // WHEN the next refresh fails
    vi.advanceTimersByTime(FEATURE_FLAGS_REFRESH_INTERVAL_MS);
    TestBed.tick();
    httpTesting
      .expectOne(configUrl)
      .flush(null, { status: 503, statusText: 'Unavailable' });
    await whenStable();

    // THEN the previous flags stay in place
    expect(store.isEnabled()('siteTableInlineEdit')).toBe(true);
  });

  it('should refresh the flags at each interval while the tab is visible', async () => {
    // GIVEN the flags were loaded once in a visible tab
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    setVisibility('visible');
    const store = setup();
    await flushConfig([]);

    // WHEN the refresh interval elapses
    vi.advanceTimersByTime(FEATURE_FLAGS_REFRESH_INTERVAL_MS);
    TestBed.tick();

    // THEN the configuration is fetched again and the new flag applies
    httpTesting.expectOne(configUrl).flush({ featureFlags: ['siteTableInlineEdit'] });
    await whenStable();
    expect(store.isEnabled()('siteTableInlineEdit')).toBe(true);
  });

  it('should not refresh while the tab is hidden, then refresh when it becomes visible', async () => {
    // GIVEN the flags were loaded, then the tab went to the background
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    setup();
    await flushConfig([]);
    setVisibility('hidden');
    document.dispatchEvent(new Event('visibilitychange'));

    // WHEN the interval elapses in the background
    vi.advanceTimersByTime(FEATURE_FLAGS_REFRESH_INTERVAL_MS);
    TestBed.tick();

    // THEN nothing is fetched
    httpTesting.expectNone(configUrl);

    // WHEN the tab becomes visible again
    setVisibility('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    TestBed.tick();

    // THEN the configuration is fetched right away
    httpTesting.expectOne(configUrl).flush({ featureFlags: [] });
    await whenStable();
  });

  it('should restart the interval when the tab becomes visible again', async () => {
    // GIVEN the flags were loaded, then the tab came back just before the interval elapsed
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    setup();
    await flushConfig([]);
    vi.advanceTimersByTime(FEATURE_FLAGS_REFRESH_INTERVAL_MS - 1000);
    document.dispatchEvent(new Event('visibilitychange'));
    TestBed.tick();
    httpTesting.expectOne(configUrl).flush({ featureFlags: [] });
    await whenStable();

    // WHEN the first interval would have elapsed
    vi.advanceTimersByTime(1000);
    TestBed.tick();

    // THEN no duplicate refresh is sent
    httpTesting.expectNone(configUrl);
  });

  it('should stop refreshing once the injector is destroyed', async () => {
    // GIVEN the flags were loaded
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    setup();
    await flushConfig([]);

    // WHEN the injector is destroyed and the interval elapses
    TestBed.resetTestingModule();
    vi.advanceTimersByTime(FEATURE_FLAGS_REFRESH_INTERVAL_MS);

    // THEN nothing is fetched anymore
    httpTesting.expectNone(configUrl);
  });

  for (const [label, event] of [
    ['replaced', featureFlagStateEvents.replaced()],
    ['removed', featureFlagStateEvents.removed()],
  ] as const) {
    it(`should fetch the configuration again when a flag state is ${label}`, async () => {
      // GIVEN the flags were loaded once
      const store = setup();
      await flushConfig([]);

      // WHEN an admin changes a flag state
      TestBed.inject(Dispatcher).dispatch(event);
      TestBed.tick();

      // THEN the configuration is fetched again and the new flag applies
      httpTesting.expectOne(configUrl).flush({ featureFlags: ['siteTableInlineEdit'] });
      await whenStable();
      expect(store.isEnabled()('siteTableInlineEdit')).toBe(true);
    });
  }
});
