import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Dispatcher } from '@ngrx/signals/events';
import { ApiBaseService } from '@core/services/api-base.service';
import { featureFlagStateEvents } from './feature-flag-states.events';
import { AdminFeatureFlagStatesStore } from './feature-flag-states.store';

const adminUrl = ApiBaseService.buildApiUrl('admin/feature-flags');

describe('AdminFeatureFlagStatesStore', () => {
  let httpTesting: HttpTestingController;
  let dispatch: ReturnType<typeof vi.spyOn>;

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);
    dispatch = vi.spyOn(TestBed.inject(Dispatcher), 'dispatch');
    return TestBed.inject(AdminFeatureFlagStatesStore);
  };

  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

  const loadWith = async (items: unknown[]) => {
    TestBed.tick();
    httpTesting.expectOne(adminUrl).flush({ items });
    await whenStable();
  };

  afterEach(() => {
    httpTesting.verify();
  });

  it('should load the stored states as soon as it is injected', async () => {
    // GIVEN the backend stores one flag
    const store = setup();

    // WHEN the store is injected
    await loadWith([
      {
        name: 'siteTableInlineEdit',
        isEnabled: false,
        updatedByName: 'Admin User',
        updatedAt: '2026-11-05T10:00:00Z',
      },
    ]);

    // THEN the states are exposed
    expect(store.states()).toHaveLength(1);
    expect(store.states()[0].updatedByName).toBe('Admin User');
  });

  it('should expose the error and no state when the list cannot be loaded', async () => {
    // GIVEN the backend refuses the list
    const store = setup();

    // WHEN the store is injected
    TestBed.tick();
    httpTesting.expectOne(adminUrl).flush(null, { status: 403, statusText: 'Forbidden' });
    await whenStable();

    // THEN the error is exposed and reading the states does not throw
    expect(store.error()).toBeTruthy();
    expect(store.states()).toEqual([]);
  });

  it('should fetch the list again on reload', async () => {
    // GIVEN the states were loaded
    const store = setup();
    await loadWith([]);

    // WHEN a reload is requested
    store.reload();
    TestBed.tick();

    // THEN the list is fetched again
    httpTesting.expectOne(adminUrl).flush({ items: [] });
    await whenStable();
  });

  it('should PUT the new state, announce it and reload the list', async () => {
    // GIVEN the states were loaded
    const store = setup();
    await loadWith([]);

    // WHEN a flag is switched on
    const pending = store.replace({ name: 'siteTableInlineEdit', isEnabled: true });
    TestBed.tick();
    const put = httpTesting.expectOne(`${adminUrl}/siteTableInlineEdit`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ isEnabled: true });
    put.flush({
      name: 'siteTableInlineEdit',
      isEnabled: true,
      updatedByName: 'Admin User',
      updatedAt: '2026-11-05T10:00:00Z',
    });
    const result = await pending;
    TestBed.tick();

    // THEN the change is announced and the list reloads
    expect(dispatch).toHaveBeenCalledWith(featureFlagStateEvents.replaced());
    httpTesting.expectOne(adminUrl).flush({ items: [] });
    await whenStable();
    expect(result.status).toBe('success');
  });

  it('should DELETE the flag, announce it and reload the list', async () => {
    // GIVEN the states were loaded
    const store = setup();
    await loadWith([]);

    // WHEN an obsolete flag is removed
    const pending = store.remove('oldFlag');
    TestBed.tick();
    const del = httpTesting.expectOne(`${adminUrl}/oldFlag`);
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
    const result = await pending;
    TestBed.tick();

    // THEN the change is announced and the list reloads
    expect(dispatch).toHaveBeenCalledWith(featureFlagStateEvents.removed());
    httpTesting.expectOne(adminUrl).flush({ items: [] });
    await whenStable();
    expect(result.status).toBe('success');
  });
});
