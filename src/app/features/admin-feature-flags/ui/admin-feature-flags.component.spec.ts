import { ApplicationRef, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { Notification } from '@shared/components/notification/notification.component';
import { ApiBaseService } from '@core/services/api-base.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { FeatureFlagListResponse } from '@domains/admin/feature-flags/feature-flag-states.models';
import { AdminFeatureFlagsFacade } from '../admin-feature-flags.facade';
import { AdminFeatureFlagsStore } from '../admin-feature-flags.store';
import { AdminFeatureFlagsComponent } from './admin-feature-flags.component';

const adminUrl = ApiBaseService.buildApiUrl('admin/feature-flags');

const storedOff: FeatureFlagListResponse = { items: [] };
const storedOn: FeatureFlagListResponse = {
  items: [
    {
      name: 'siteTableInlineEdit',
      isEnabled: true,
      updatedByName: 'Admin User',
      updatedAt: '2026-11-05T10:00:00Z',
    },
  ],
};

const storedWithObsolete: FeatureFlagListResponse = {
  items: [
    ...storedOn.items,
    { name: 'oldFlag', isEnabled: true, updatedByName: 'Admin User', updatedAt: null },
  ],
};

describe('AdminFeatureFlagsComponent', () => {
  let user: UserEvent;
  let httpTesting: HttpTestingController;
  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();
  const inlineEditSwitch = () =>
    within(screen.getByRole('group', { name: /Activation de Édition inline/ }));

  async function renderComponent(
    stored: FeatureFlagListResponse,
    canWrite = true,
  ): Promise<void> {
    user = userEvent.setup();
    await render('<ipper-admin-feature-flags /><actee-notification />', {
      imports: [AdminFeatureFlagsComponent, Notification],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthenticationStore, useValue: { hasPermissions: () => canWrite } },
        AdminFeatureFlagsStore,
        AdminFeatureFlagsFacade,
      ],
    });

    httpTesting = TestBed.inject(HttpTestingController);
    TestBed.tick();
    httpTesting.expectOne(adminUrl).flush(stored);
    await whenStable();
  }

  afterEach(() => {
    httpTesting.verify();
  });

  it('should display the heading and the catalog flags', async () => {
    // GIVEN the backend stores nothing
    await renderComponent(storedOff);

    // THEN the catalog row is listed, off
    expect(screen.getByRole('heading', { name: 'Feature flags' })).toBeInTheDocument();
    expect(screen.getByText('Édition inline du tableau des sites')).toBeInTheDocument();
    expect(inlineEditSwitch().getByRole('radio', { name: 'Inactive' })).toBeChecked();
  });

  it('should show the stored state with its author', async () => {
    // GIVEN the backend stores the flag as enabled
    await renderComponent(storedOn);

    // THEN the row shows it active and attributed
    expect(inlineEditSwitch().getByRole('radio', { name: 'Active' })).toBeChecked();
    expect(screen.getByText('Admin User')).toBeInTheDocument();
  });

  it('should PUT the new state when the switch is clicked', async () => {
    // GIVEN an admin with the write permission
    await renderComponent(storedOff);

    // WHEN the switch is clicked
    await user.click(inlineEditSwitch().getByRole('radio', { name: 'Active' }));
    TestBed.tick();

    // THEN the state is sent and both lists refresh
    const put = httpTesting.expectOne(`${adminUrl}/siteTableInlineEdit`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ isEnabled: true });
    put.flush(storedOn.items[0]);
    TestBed.tick();

    httpTesting.expectOne(adminUrl).flush(storedOn);
    await whenStable();
    expect(inlineEditSwitch().getByRole('radio', { name: 'Active' })).toBeChecked();
  });

  it('should disable the switch without the write permission', async () => {
    // GIVEN a reader of the administration
    await renderComponent(storedOff, false);

    // THEN the switch is disabled
    expect(
      screen.getByRole('group', { name: /Activation de Édition inline/ }),
    ).toBeDisabled();
  });

  it('should hide the obsolete section when every stored flag is in the catalog', async () => {
    // GIVEN only catalog flags are stored
    await renderComponent(storedOn);

    // THEN no obsolete section is shown
    expect(
      screen.queryByRole('heading', { name: 'Flags obsolètes' }),
    ).not.toBeInTheDocument();
  });

  it('should DELETE an obsolete flag from its section', async () => {
    // GIVEN the backend stores a flag removed from the catalog
    await renderComponent(storedWithObsolete);
    expect(screen.getByRole('heading', { name: 'Flags obsolètes' })).toBeInTheDocument();

    // WHEN the admin deletes it
    await user.click(screen.getByRole('button', { name: 'Supprimer le flag oldFlag' }));
    TestBed.tick();

    // THEN the deletion is sent and the list refreshes without the section
    const del = httpTesting.expectOne(`${adminUrl}/oldFlag`);
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
    TestBed.tick();
    httpTesting.expectOne(adminUrl).flush(storedOn);
    await whenStable();
    expect(
      screen.queryByRole('heading', { name: 'Flags obsolètes' }),
    ).not.toBeInTheDocument();
  });
});
