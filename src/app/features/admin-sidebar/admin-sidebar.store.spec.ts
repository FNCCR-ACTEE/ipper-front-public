import { ApplicationRef, provideZonelessChangeDetection, resource } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dispatcher } from '@ngrx/signals/events';
import type { Mock } from 'vitest';
import { AdminDeclarationsOpEnfantsApiService } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.api';
import { verificationPerimetreEvents } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.events';
import {
  EMPTY_VERIFICATION_COUNTS,
  VerificationPerimetreCounts,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { AdminDemandesAjoutApiService } from '@domains/admin/demandes-ajout/demandes-ajout.api';
import { demandeAjoutEvents } from '@domains/admin/demandes-ajout/demandes-ajout.events';
import { demandeAccesEvents } from '@domains/admin/demandes-acces/demandes-acces.events';
import {
  DemandesAccesPendingCounts,
  UNKNOWN_PENDING_COUNTS,
} from '@domains/admin/demandes-acces/demandes-acces.models';
import { AdminSidebarStore } from './admin-sidebar.store';

describe('AdminSidebarStore', () => {
  let store: InstanceType<typeof AdminSidebarStore>;
  let countsLoader: Mock;
  let verificationsCountsLoader: Mock;

  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

  beforeEach(() => {
    localStorage.clear();
    countsLoader = vi
      .fn()
      .mockName('pendingCountsLoader')
      .mockResolvedValue({ public: 5, private: 3 });
    verificationsCountsLoader = vi
      .fn()
      .mockName('verificationsCountsLoader')
      .mockResolvedValue({ aVerifier: 2, verifie: 7 });

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: AdminDemandesAjoutApiService,
          useValue: {
            createPendingCountsResource: () =>
              resource<DemandesAccesPendingCounts, unknown>({
                loader: () => countsLoader(),
                defaultValue: UNKNOWN_PENDING_COUNTS,
              }),
          },
        },
        {
          provide: AdminDeclarationsOpEnfantsApiService,
          useValue: {
            createVerificationsCountsResource: () =>
              resource<VerificationPerimetreCounts, unknown>({
                loader: () => verificationsCountsLoader(),
                defaultValue: EMPTY_VERIFICATION_COUNTS,
              }),
          },
        },
      ],
    });
    store = TestBed.inject(AdminSidebarStore);
  });

  it('should be created', () => {
    expect(store).toBeTruthy();
  });

  it('should initialize with minimized set to false', () => {
    expect(store.minimized()).toBe(false);
  });

  it('should toggle minimized state', () => {
    expect(store.minimized()).toBe(false);
    store.toggle();
    expect(store.minimized()).toBe(true);
    store.toggle();
    expect(store.minimized()).toBe(false);
  });

  it('should expose unknown counters and a zero total before the counts are loaded', () => {
    expect(store.demandesPendingCountByType()).toEqual(UNKNOWN_PENDING_COUNTS);
    expect(store.demandesPendingTotal()).toBe(0);
  });

  it('should add the public and private pending counts', async () => {
    await whenStable();

    expect(countsLoader).toHaveBeenCalledTimes(1);
    expect(store.demandesPendingCountByType()).toEqual({ public: 5, private: 3 });
    expect(store.demandesPendingTotal()).toBe(8);
  });

  it('should reload the counts when a request is accepted or refused', async () => {
    await whenStable();
    countsLoader.mockResolvedValue({ public: 4, private: 3 });

    TestBed.inject(Dispatcher).dispatch(demandeAccesEvents.accepted());
    await whenStable();

    expect(countsLoader).toHaveBeenCalledTimes(2);
    expect(store.demandesPendingTotal()).toBe(7);

    countsLoader.mockResolvedValue({ public: 3, private: 3 });
    TestBed.inject(Dispatcher).dispatch(demandeAccesEvents.refused());
    await whenStable();

    expect(countsLoader).toHaveBeenCalledTimes(3);
    expect(store.demandesPendingTotal()).toBe(6);
  });

  it('should not reload the counts when a decision fails', async () => {
    await whenStable();

    TestBed.inject(Dispatcher).dispatch(demandeAccesEvents.failed());
    await whenStable();

    expect(countsLoader).toHaveBeenCalledTimes(1);
  });

  it('should reload the counts when a creation request is accepted or refused', async () => {
    await whenStable();
    countsLoader.mockResolvedValue({ public: 2, private: 3 });

    TestBed.inject(Dispatcher).dispatch(demandeAjoutEvents.accepted());
    await whenStable();

    expect(countsLoader).toHaveBeenCalledTimes(2);
    expect(store.demandesPendingTotal()).toBe(5);
  });

  it('should expose the number of perimeter requests to verify', async () => {
    expect(store.verificationsAVerifierTotal()).toBe(0);
    await whenStable();

    expect(verificationsCountsLoader).toHaveBeenCalledTimes(1);
    expect(store.verificationsAVerifierTotal()).toBe(2);
  });

  it('should reload the verification counts once a request is verified', async () => {
    await whenStable();
    verificationsCountsLoader.mockResolvedValue({ aVerifier: 1, verifie: 8 });

    TestBed.inject(Dispatcher).dispatch(verificationPerimetreEvents.verified('verif-1'));
    await whenStable();

    expect(verificationsCountsLoader).toHaveBeenCalledTimes(2);
    expect(store.verificationsAVerifierTotal()).toBe(1);
    expect(countsLoader).toHaveBeenCalledTimes(1);
  });
});
