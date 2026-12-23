import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AdminProposition } from '@domains/admin-propositions/admin-propositions.models';
import { AdminPropositionsStore } from '@domains/admin-propositions/admin-propositions.store';
import { StatutCollectivitesAdherentes } from '@domains/declarations-perimetre/declarations-perimetre.models';
import { DeclarationsPerimetreStore } from '@domains/declarations-perimetre/declarations-perimetre.store';
import { OpStore } from '@domains/op/op.store';
import { TeamManagementStore } from '@domains/team-management/team-management.store';
import { ScenarioCollectivitesAdherentes } from './collectivites-adherentes.scenario';
import { CollectivitesAdherentesStore } from './collectivites-adherentes.store';

const PROPOSITION: AdminProposition = {
  email: 'invite@saumur.fr',
  createdAt: '2026-11-02T10:00:00Z',
  proposedBy: { prenom: 'Kristof', nom: 'Sona' },
};

function buildStatut(
  overrides: Partial<StatutCollectivitesAdherentes> = {},
): StatutCollectivitesAdherentes {
  return {
    opId: 'op-1',
    declarationValidee: false,
    status: null,
    declaree: false,
    collectivites: null,
    majLe: null,
    majPar: null,
    isAdmin: false,
    administrateurs: [],
    ...overrides,
  };
}

describe('CollectivitesAdherentesStore', () => {
  const statut = signal<StatutCollectivitesAdherentes | undefined>(undefined);
  const propositions = signal<AdminProposition[]>([]);
  const members = signal<unknown[]>([]);

  function setup(): InstanceType<typeof CollectivitesAdherentesStore> {
    TestBed.configureTestingModule({
      providers: [
        CollectivitesAdherentesStore,
        {
          provide: DeclarationsPerimetreStore,
          useValue: {
            statut,
            notifyAdminsIsPending: signal(false),
          },
        },
        { provide: OpStore, useValue: { selectedOpData: signal({ nom: 'Saumur' }) } },
        { provide: TeamManagementStore, useValue: { members } },
        { provide: AdminPropositionsStore, useValue: { propositions } },
      ],
    });
    return TestBed.inject(CollectivitesAdherentesStore);
  }

  beforeEach(() => {
    statut.set(undefined);
    propositions.set([]);
    members.set([]);
  });

  it('derives the scenario and counts from the status', () => {
    const store = setup();
    statut.set(
      buildStatut({
        administrateurs: [
          { nom: 'Martin', prenom: 'Léa' },
          { nom: 'Durand', prenom: 'Paul' },
        ],
      }),
    );
    members.set([{}, {}, {}]);

    expect(store.scenario()).toBe(
      ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN,
    );
    expect(store.organisme()).toBe('Saumur');
    expect(store.adminCount()).toBe(2);
    expect(store.otherUsersCount()).toBe(2);
  });

  it('exposes the admin propositions of the domain as invitations', () => {
    const store = setup();

    propositions.set([PROPOSITION]);

    expect(store.invitations()).toEqual([PROPOSITION]);
  });

  it('flags the undeclared status only for an OP with member collectivités', () => {
    const store = setup();

    expect(store.isUndeclared()).toBe(false);

    statut.set(buildStatut({ declaree: false, isAdmin: true }));
    expect(store.isUndeclared()).toBe(true);

    statut.set(buildStatut({ declaree: true, isAdmin: true }));
    expect(store.isUndeclared()).toBe(false);

    statut.set(buildStatut({ declaree: null }));
    expect(store.isUndeclared()).toBe(false);
  });

  it('exposes the declared list, sorted, with its last update', () => {
    const store = setup();
    statut.set(
      buildStatut({
        declaree: true,
        isAdmin: true,
        collectivites: [
          { id: '2', nom: 'Gennes-Val-de-Loire', typeOp: 'COMMUNE', siren: '200060879' },
          { id: '1', nom: 'Allonnes', typeOp: 'COMMUNE', siren: '214900016' },
        ],
        majLe: '2026-10-13T09:30:00Z',
        majPar: { prenom: 'Alexandra', nom: 'Kostanov' },
      }),
    );

    expect(store.isDeclared()).toBe(true);
    expect(store.canEditList()).toBe(true);
    expect(store.collectivites().map((c) => c.nom)).toEqual([
      'Allonnes',
      'Gennes-Val-de-Loire',
    ]);
    expect(store.collectivitesCount()).toBe(2);
    expect(store.lastUpdateDate()).toBe('13/10/2026');
    expect(store.lastUpdateAuthor()).toBe('Alexandra Kostanov');
  });

  it('lets only an administrator edit the declared list', () => {
    const store = setup();

    statut.set(buildStatut({ declaree: true, isAdmin: false }));

    expect(store.isDeclared()).toBe(true);
    expect(store.canEditList()).toBe(false);
  });

  it('has no list nor last update before the declaration', () => {
    const store = setup();

    statut.set(buildStatut({ declaree: false, isAdmin: true }));

    expect(store.isDeclared()).toBe(false);
    expect(store.collectivites()).toEqual([]);
    expect(store.lastUpdateDate()).toBeNull();
    expect(store.lastUpdateAuthor()).toBe('');
  });
});
