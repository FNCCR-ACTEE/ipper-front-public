import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { VERIFICATION_DETAIL_FIXTURE } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.fixture';
import { VerificationPerimetreDetail } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { AdminVerificationsPerimetreStore } from '@domains/admin/declarations-op-enfants/verifications-perimetre.store';
import { VerificationPerimetreDetailStore } from './verification-perimetre-detail.store';

describe('VerificationPerimetreDetailStore', () => {
  let store: InstanceType<typeof VerificationPerimetreDetailStore>;
  const detail = signal<VerificationPerimetreDetail | null>(VERIFICATION_DETAIL_FIXTURE);
  const detailError = signal<Error | undefined>(undefined);

  beforeEach(() => {
    detail.set(VERIFICATION_DETAIL_FIXTURE);
    detailError.set(undefined);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        VerificationPerimetreDetailStore,
        {
          provide: AdminVerificationsPerimetreStore,
          useValue: {
            detail,
            detailError,
            isDetailLoading: signal(false),
            verifierIsPending: signal(false),
          },
        },
      ],
    });
    store = TestBed.inject(VerificationPerimetreDetailStore);
  });

  it('should describe the request header', () => {
    expect(store.opNom()).toBe('CA Saumur Val de Loire');
    expect(store.statut()?.label).toBe('À vérifier');
    expect(store.isAVerifier()).toBe(true);
    expect(store.declarant()).toBe('Dupont Jeanne');
    expect(store.sourceLabel()).toBe('Import membre');
  });

  it('should count and label the added and removed children', () => {
    expect(store.enfants().map((enfant) => [enfant.siren, enfant.diff])).toEqual([
      ['214900023', 'ajoute'],
      ['214900015', 'conserve'],
    ]);
    expect(store.enfantsActuels().map((enfant) => [enfant.siren, enfant.diff])).toEqual([
      ['214900015', 'conserve'],
      ['214900031', 'retire'],
    ]);
    expect(store.nbAjoutes()).toBe(1);
    expect(store.nbRetires()).toBe(1);
    expect(store.nbAjoutesLabel()).toBe('1 collectivité ajoutée');
    expect(store.nbRetiresLabel()).toBe('1 collectivité retirée');
  });

  it('should expose empty views without a detail', () => {
    detail.set(null);

    expect(store.opNom()).toBe('');
    expect(store.statut()).toBeNull();
    expect(store.isAVerifier()).toBe(false);
    expect(store.declarant()).toBe('-');
    expect(store.enfants()).toEqual([]);
    expect(store.enfantsActuels()).toEqual([]);
    expect(store.nbAjoutesLabel()).toBe('0 collectivité ajoutée');
    expect(store.hasError()).toBe(false);
  });

  it('should flag a loading error', () => {
    detailError.set(new Error('404'));

    expect(store.hasError()).toBe(true);
  });
});
