import { MutationResult } from '@angular-architects/ngrx-toolkit';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotificationService } from '@shared/components/notification/notification.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  FEATURE_FLAG_CATALOG,
  FeatureFlagState,
} from '@domains/admin/feature-flags/feature-flag-states.models';
import { AdminFeatureFlagStatesStore } from '@domains/admin/feature-flags/feature-flag-states.store';
import { AdminFeatureFlagsFacade } from './admin-feature-flags.facade';
import { AdminFeatureFlagsStore } from './admin-feature-flags.store';

describe('AdminFeatureFlagsFacade', () => {
  const catalogNames = FEATURE_FLAG_CATALOG.map((definition) => definition.name);

  const setup = (states: FeatureFlagState[] = [], canWrite = true) => {
    const statesStore = {
      states: signal(states),
      isLoading: signal(false),
      error: signal<unknown>(undefined),
      reload: vi.fn(),
      replace: vi.fn(async (): Promise<MutationResult<FeatureFlagState>> => ({
        status: 'success',
        value: states[0],
      })),
      remove: vi.fn(async (): Promise<MutationResult<void>> => ({
        status: 'success',
        value: undefined,
      })),
    };
    const notification = { success: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: AdminFeatureFlagStatesStore, useValue: statesStore },
        { provide: AuthenticationStore, useValue: { hasPermissions: () => canWrite } },
        { provide: NotificationService, useValue: notification },
        AdminFeatureFlagsStore,
        AdminFeatureFlagsFacade,
      ],
    });

    return {
      facade: TestBed.inject(AdminFeatureFlagsFacade),
      statesStore,
      notification,
    };
  };

  it('should list every catalog flag as off when the backend knows none', () => {
    // GIVEN no stored state
    const { facade } = setup();

    // WHEN / THEN the catalog is listed, all off
    expect(facade.rows().map((row) => row.name)).toEqual(catalogNames);
    expect(facade.rows()[0].isEnabled).toBe(false);
    expect(facade.rows()[0].updatedByName).toBeNull();
  });

  it('should merge the stored state into the catalog row', () => {
    // GIVEN the backend stores the flag as enabled
    const { facade } = setup([
      {
        name: 'siteTableInlineEdit',
        isEnabled: true,
        updatedByName: 'Admin User',
        updatedAt: '2026-11-05T10:00:00Z',
      },
    ]);

    // WHEN / THEN the row carries the state
    expect(facade.rows()[0].isEnabled).toBe(true);
    expect(facade.rows()[0].updatedByName).toBe('Admin User');
    expect(facade.rows()[0].label).toBe('Édition inline du tableau des sites');
  });

  it('should expose the write permission when the user holds it', () => {
    expect(setup([], true).facade.canWrite()).toBe(true);
  });

  it('should deny the write permission when the user lacks it', () => {
    expect(setup([], false).facade.canWrite()).toBe(false);
  });

  it('should delegate reload to the domain store', () => {
    const { facade, statesStore } = setup();

    facade.reload();

    expect(statesStore.reload).toHaveBeenCalledOnce();
  });

  it('should switch the flag and notify on success', async () => {
    // GIVEN a row
    const { facade, statesStore, notification } = setup();
    const row = facade.rows()[0];

    // WHEN the admin switches it on
    await facade.toggle(row, true);

    // THEN the domain mutation runs and the success is notified
    expect(statesStore.replace).toHaveBeenCalledWith({
      name: 'siteTableInlineEdit',
      isEnabled: true,
    });
    expect(notification.success).toHaveBeenCalledOnce();
    expect(notification.error).not.toHaveBeenCalled();
  });

  it('should notify an error when the switch fails', async () => {
    // GIVEN the backend refuses
    const { facade, statesStore, notification } = setup();
    statesStore.replace.mockResolvedValueOnce({
      status: 'error',
      error: new Error('403'),
    });

    // WHEN the admin switches the flag
    await facade.toggle(facade.rows()[0], true);

    // THEN an error is notified
    expect(notification.error).toHaveBeenCalledOnce();
    expect(notification.success).not.toHaveBeenCalled();
  });

  it('should list the stored flags missing from the catalog as obsolete', () => {
    // GIVEN the backend stores a catalog flag and a flag removed from the front
    const { facade } = setup([
      {
        name: 'siteTableInlineEdit',
        isEnabled: true,
        updatedByName: null,
        updatedAt: null,
      },
      { name: 'oldFlag', isEnabled: true, updatedByName: 'Admin User', updatedAt: null },
    ]);

    // WHEN / THEN only the unknown flag is obsolete, and it is not a catalog row
    expect(facade.obsoleteFlags().map((flag) => flag.name)).toEqual(['oldFlag']);
    expect(facade.rows().map((row) => row.name)).toEqual(catalogNames);
  });

  it('should delete an obsolete flag and notify on success', async () => {
    // GIVEN an obsolete flag
    const obsolete = {
      name: 'oldFlag',
      isEnabled: true,
      updatedByName: null,
      updatedAt: null,
    };
    const { facade, statesStore, notification } = setup([obsolete]);

    // WHEN the admin deletes it
    await facade.deleteObsolete(obsolete);

    // THEN the domain mutation runs and the success is notified
    expect(statesStore.remove).toHaveBeenCalledWith('oldFlag');
    expect(notification.success).toHaveBeenCalledOnce();
  });

  it('should notify an error when the deletion fails', async () => {
    // GIVEN the backend refuses the deletion
    const obsolete = {
      name: 'oldFlag',
      isEnabled: true,
      updatedByName: null,
      updatedAt: null,
    };
    const { facade, statesStore, notification } = setup([obsolete]);
    statesStore.remove.mockResolvedValueOnce({
      status: 'error',
      error: new Error('403'),
    });

    // WHEN the admin deletes it
    await facade.deleteObsolete(obsolete);

    // THEN an error is notified
    expect(notification.error).toHaveBeenCalledOnce();
    expect(notification.success).not.toHaveBeenCalled();
  });
});
