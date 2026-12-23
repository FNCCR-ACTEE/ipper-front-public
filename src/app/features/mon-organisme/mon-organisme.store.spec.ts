import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OP, TypeOP } from '@domains/op/op.models';
import { OpStore } from '@domains/op/op.store';
import { OpTeam } from '@domains/team-management/team-management.models';
import { TeamManagementStore } from '@domains/team-management/team-management.store';
import { MonOrganismeStore } from './mon-organisme.store';

const OP_ID = '213905234';

describe('MonOrganismeStore', () => {
  let store: InstanceType<typeof MonOrganismeStore>;
  const selectedOpData = signal<OP | null>({
    id: OP_ID,
    nom: 'Saumur Agglomération',
    typeOp: TypeOP.CA,
    children: [
      { id: '200000158', nom: 'Allonnes', typeOp: TypeOP.COMMUNE, children: [] },
    ],
  });
  const opTeam = signal<OpTeam | null>(null);
  const opTeamError = signal<Error | undefined>(undefined);
  const canReadTeam = signal(true);
  const hasPermissions = vi.fn(() => canReadTeam());

  beforeEach(() => {
    opTeam.set(null);
    opTeamError.set(undefined);
    canReadTeam.set(true);
    hasPermissions.mockClear();

    TestBed.configureTestingModule({
      providers: [
        MonOrganismeStore,
        {
          provide: OpStore,
          useValue: {
            selectedOpData,
            selectedOpId: signal(OP_ID),
            selectedOpAcronym: signal('SA'),
            selectedOpColor: signal('rgb(1, 2, 3, 0.6)'),
          },
        },
        { provide: TeamManagementStore, useValue: { opTeam, opTeamError } },
        { provide: AuthenticationStore, useValue: { hasPermissions } },
      ],
    });
    store = TestBed.inject(MonOrganismeStore);
  });

  it('should expose the organisme identity', () => {
    expect(store.organismeName()).toBe('Saumur Agglomération');
    expect(store.organismeInitials()).toBe('SA');
    expect(store.organismeColor()).toBe('rgb(1, 2, 3, 0.6)');
    expect(store.organismeType()).toEqual({
      prefix: 'Organisme parent (OP) :',
      type: 'Communauté d’agglomération',
    });
    expect(store.siren()).toBe(OP_ID);
  });

  it('should not report a missing administrator before the team is loaded', () => {
    expect(store.hasNoAdministrator()).toBe(false);
    expect(store.administratorsTitle()).toBe('Administrateur(s)');
  });

  it('should list only the administrators of the team', () => {
    opTeam.set({
      items: [
        { prenom: 'Clémence', nom: 'White', isAdmin: true },
        { prenom: 'Kristof', nom: 'Sona', isAdmin: false },
        { prenom: 'Jacques', nom: 'Dupond', isAdmin: true },
      ],
      total: 3,
      adminCount: 2,
    });

    expect(store.administratorsTitle()).toBe('Administrateur(s) (2)');
    expect(store.administratorNames()).toBe('Clémence White, Jacques Dupond');
    expect(store.hasNoAdministrator()).toBe(false);
  });

  it('should not report a missing administrator when the team failed to load', () => {
    opTeamError.set(new Error('500'));

    expect(store.hasNoAdministrator()).toBe(false);
    expect(store.administratorsTitle()).toBe('Administrateur(s)');
    expect(store.administratorNames()).toBe('');
  });

  it('should report a missing administrator when the team has no admin', () => {
    opTeam.set({
      items: [{ prenom: 'Kristof', nom: 'Sona', isAdmin: false }],
      total: 1,
      adminCount: 0,
    });

    expect(store.hasNoAdministrator()).toBe(true);
    expect(store.administratorsTitle()).toBe('Administrateur(s) (0)');
  });

  it('should let only team managers open the team management page', () => {
    expect(store.canManageTeam()).toBe(true);
    expect(hasPermissions).toHaveBeenCalledWith(
      PERMISSION_MODULE.GESTION_EQUIPE,
      PERMISSION_ACTION.READ,
      OP_ID,
    );

    canReadTeam.set(false);

    expect(store.canManageTeam()).toBe(false);
  });

  it('should not show the team before it is loaded', () => {
    expect(store.hasTeam()).toBe(false);
    expect(store.teamLoadFailed()).toBe(false);
    expect(store.teamMembers()).toEqual([]);
    expect(store.teamSummary()).toBe('');
  });

  it('should summarize the team with the counts of the API', () => {
    opTeam.set({
      items: [
        { prenom: 'Clémence', nom: 'White', isAdmin: true },
        { prenom: 'Kristof', nom: 'Sona', isAdmin: false },
        { prenom: 'Lucie', nom: 'Durand', isAdmin: false },
      ],
      total: 3,
      adminCount: 1,
    });

    expect(store.hasTeam()).toBe(true);
    expect(store.teamMembers().map((m) => m.initials)).toEqual(['CW', 'KS', 'LD']);
    expect(store.teamSummary()).toBe('3 utilisateurs dont 1 administrateur.');
  });

  it('should report a team that fails to load', () => {
    opTeamError.set(new Error('500'));

    expect(store.hasTeam()).toBe(false);
    expect(store.teamLoadFailed()).toBe(true);
  });
});
