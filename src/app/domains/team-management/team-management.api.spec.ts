import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { TeamManagementApiService } from './team-management.api';
import { OpTeam } from './team-management.models';

const OP_ID = '213905234';

const TEAM: OpTeam = {
  items: [
    { prenom: 'Clémence', nom: 'White', isAdmin: true },
    { prenom: 'Kristof', nom: 'Sona', isAdmin: false },
  ],
  total: 2,
  adminCount: 1,
};

describe('TeamManagementApiService', () => {
  let service: TeamManagementApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OpStore, useValue: { selectedOpId: signal<string | null>(null) } },
        { provide: AuthenticationStore, useValue: { hasPermissions: () => false } },
      ],
    });
    service = TestBed.inject(TeamManagementApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should get the team of the given OP', async () => {
    const team = service.getOpTeam(OP_ID);

    const request = http.expectOne((req) =>
      req.url.endsWith(`organismes-publics/${OP_ID}/equipe`),
    );
    expect(request.request.method).toBe('GET');
    request.flush(TEAM);

    await expect(team).resolves.toEqual(TEAM);
  });
});
