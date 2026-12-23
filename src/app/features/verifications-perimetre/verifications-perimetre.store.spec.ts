import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  VERIFICATION_FIXTURE,
  VERIFICATION_VERIFIEE_FIXTURE,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.fixture';
import {
  VerificationPerimetre,
  VerificationsPerimetreListParams,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { AdminVerificationsPerimetreStore } from '@domains/admin/declarations-op-enfants/verifications-perimetre.store';
import { DECLARATIONS_PERIMETRE_TABS } from '@features/declarations-perimetre/declarations-perimetre.model';
import { DeclarationsPerimetreTabsStore } from '@features/declarations-perimetre/declarations-perimetre-tabs.store';
import { VerificationsPerimetreStore } from './verifications-perimetre.store';

describe('VerificationsPerimetreStore', () => {
  let store: InstanceType<typeof VerificationsPerimetreStore>;
  const verifications = signal<VerificationPerimetre[]>([
    VERIFICATION_FIXTURE,
    VERIFICATION_VERIFIEE_FIXTURE,
  ]);
  const listParams = signal<VerificationsPerimetreListParams>({
    verificationStatus: 'a_verifier',
    orderDirection: 'desc',
    page: 3,
    pageSize: 10,
  });
  const listError = signal<Error | undefined>(undefined);
  const isListLoading = signal(false);

  beforeEach(() => {
    listError.set(undefined);
    isListLoading.set(false);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        VerificationsPerimetreStore,
        {
          provide: AdminVerificationsPerimetreStore,
          useValue: {
            verifications,
            listParams,
            listError,
            isListLoading,
            total: signal(12),
            counts: signal({ aVerifier: 4, verifie: 8 }),
          },
        },
      ],
    });
    store = TestBed.inject(VerificationsPerimetreStore);
  });

  it('should remember the verifications tab as the last visited one', () => {
    expect(TestBed.inject(DeclarationsPerimetreTabsStore).lastTab()).toBe(
      DECLARATIONS_PERIMETRE_TABS.VERIFICATIONS,
    );
  });

  it('should expose the requests as table rows', () => {
    expect(store.rows().map((row) => row.declarant)).toEqual([
      'Dupont Jeanne',
      'Dupont Jeanne',
    ]);
    expect(store.dataTable().map((row) => row.id)).toEqual(['verif-1', 'verif-2']);
  });

  it('should expose the paginator index from the API page', () => {
    expect(store.pageIndex()).toBe(2);
    expect(store.pageSize()).toBe(10);
    expect(store.statusFilter()).toBe('a_verifier');
    expect(store.orderDirection()).toBe('desc');
    expect(store.total()).toBe(12);
  });

  it('should list the status filters with the queue counts', () => {
    expect(store.statutFilterOptions().map((option) => option.label)).toEqual([
      'Tous les statuts',
      'À vérifier (4)',
      'Vérifié (8)',
    ]);
  });

  it('should explain an empty table from the loading and error states', () => {
    expect(store.emptyTableMessage()).toBe('Aucune demande ne correspond à ce filtre.');

    isListLoading.set(true);
    expect(store.emptyTableMessage()).toBe('Chargement des demandes…');

    listError.set(new Error('boom'));
    expect(store.hasError()).toBe(true);
    expect(store.emptyTableMessage()).toBe(
      'Impossible de charger les demandes de vérification.',
    );
  });
});
