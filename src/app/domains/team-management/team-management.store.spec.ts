import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { OpTeam } from './team-management.models';
import { TeamManagementStore } from './team-management.store';

const OP_ID = '213905234';

const TEAM: OpTeam = {
  items: [
    { prenom: 'Clémence', nom: 'White', isAdmin: true },
    { prenom: 'Kristof', nom: 'Sona', isAdmin: false },
  ],
  total: 2,
  adminCount: 1,
};

describe('TeamManagementStore', () => {
  const selectedOpId = signal<string | null>(null);

  const isTeamRequest = (opId: string) => (request: { url: string }) =>
    request.url.endsWith(`organismes-publics/${opId}/equipe`);

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OpStore, useValue: { selectedOpId } },
        { provide: AuthenticationStore, useValue: { hasPermissions: () => false } },
      ],
    });

    const store = TestBed.inject(TeamManagementStore);
    const http = TestBed.inject(HttpTestingController);

    return { store, http };
  };

  beforeEach(() => {
    selectedOpId.set(null);
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('should not load the team without a selected OP', () => {
    const { store, http } = setup();
    TestBed.tick();

    http.expectNone(isTeamRequest(OP_ID));
    expect(store.opTeam()).toBeNull();
  });

  it('should load the team of the selected OP', async () => {
    const { store, http } = setup();
    selectedOpId.set(OP_ID);
    TestBed.tick();

    http.expectOne(isTeamRequest(OP_ID)).flush(TEAM);

    await vi.waitFor(() => expect(store.opTeam()).toEqual(TEAM));
  });
});
