import { ApplicationRef, provideZonelessChangeDetection, resource } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dispatcher } from '@ngrx/signals/events';
import type { Mock } from 'vitest';
import { AdminDemandesAjoutApiService } from '@domains/admin/demandes-ajout/demandes-ajout.api';
import { demandeAjoutEvents } from '@domains/admin/demandes-ajout/demandes-ajout.events';
import { demandesCreationOpFixture } from '@domains/admin/demandes-ajout/demandes-ajout.fixture';
import { DemandeCreationOp } from '@domains/admin/demandes-ajout/demandes-ajout.models';
import { AdminDemandesAjoutStore } from '@domains/admin/demandes-ajout/demandes-ajout.store';
import { SortDirection } from '@shared/types/filter-sort.types';
import {
  DEMANDE_AJOUT_COLUMNS,
  DEMANDES_AJOUTS_TABS,
  DemandeAjoutOpStatut,
} from './demandes-ajouts.model';
import { DemandesAjoutsPublicsStore } from './demandes-ajouts-publics.store';
import { DemandesAjoutsTabsStore } from './demandes-ajouts-tabs.store';

describe('DemandesAjoutsPublicsStore', () => {
  let store: InstanceType<typeof DemandesAjoutsPublicsStore>;
  let createListResource: Mock;
  let listLoader: Mock;
  let accept: Mock;
  let refuse: Mock;

  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();
  const statutOf = (id: string) => store.rows().find((row) => row.id === id)?.statut;

  beforeEach(async () => {
    listLoader = vi
      .fn()
      .mockName('listLoader')
      .mockImplementation(async () => demandesCreationOpFixture);
    createListResource = vi
      .fn()
      .mockName('AdminDemandesAjoutApiService.createListResource')
      .mockImplementation(() =>
        resource<DemandeCreationOp[], unknown>({
          loader: () => listLoader(),
          defaultValue: [],
        }),
      );
    accept = vi
      .fn()
      .mockName('AdminDemandesAjoutStore.accept')
      .mockResolvedValue({ status: 'success' });
    refuse = vi
      .fn()
      .mockName('AdminDemandesAjoutStore.refuse')
      .mockResolvedValue({ status: 'success' });

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        DemandesAjoutsPublicsStore,
        { provide: AdminDemandesAjoutApiService, useValue: { createListResource } },
        { provide: AdminDemandesAjoutStore, useValue: { accept, refuse } },
      ],
    });
    store = TestBed.inject(DemandesAjoutsPublicsStore);
    await whenStable();
  });

  it('should show no row and ignore decisions when the list API is in error', async () => {
    listLoader.mockRejectedValue(new Error('500'));
    store.demandesReload();
    await whenStable();

    expect(store.rows()).toEqual([]);
    await expect(store.acceptDemande('op-1')).resolves.toBe('ignored');
    expect(accept).not.toHaveBeenCalled();
  });

  it('should create the list resource of public organisation creation requests', () => {
    expect(createListResource).toHaveBeenCalledTimes(1);
    expect(listLoader).toHaveBeenCalledTimes(1);
    expect(store.resultsCount()).toBe(5);
  });

  it('should remember the public tab as the last visited one', () => {
    expect(TestBed.inject(DemandesAjoutsTabsStore).lastTab()).toBe(
      DEMANDES_AJOUTS_TABS.PUBLICS,
    );
  });

  it('should search by collectivity name', () => {
    store.setSearchQuery('rhône');

    expect(store.resultsCount()).toBe(1);
    expect(store.rows()[0].collectivite).toBe('DÉPARTEMENT DU RHÔNE');
  });

  it('should search by siren with or without spaces', () => {
    store.setSearchQuery('243 400 017');

    expect(store.rows().map((row) => row.siren)).toEqual(['243400017']);
  });

  it('should search by requester first name or last name', () => {
    store.setSearchQuery('Sophie');

    expect(store.rows().map((row) => row.nom)).toEqual(['Lemaire']);

    store.setSearchQuery('lemaire sophie');

    expect(store.rows().map((row) => row.prenom)).toEqual(['Sophie']);
  });

  it('should filter by status', () => {
    store.setStatutFilter(DemandeAjoutOpStatut.EN_ATTENTE);

    expect(store.resultsCount()).toBe(3);
    expect(
      store.rows().every((row) => row.statut === DemandeAjoutOpStatut.EN_ATTENTE),
    ).toBe(true);
  });

  it('should sort by request date descending', () => {
    store.setSimpleSorting({
      active: DEMANDE_AJOUT_COLUMNS.date,
      direction: SortDirection.DESC,
    });

    expect(store.sortCount()).toBe(1);
    expect(store.rows()[0].nom).toBe('Rousseau');
    expect(store.rows().at(-1)?.nom).toBe('Lemaire');
  });

  it('should map api statuses to the table badges', () => {
    expect(statutOf('op-4')).toBe(DemandeAjoutOpStatut.VALIDEE);
    expect(statutOf('op-5')).toBe(DemandeAjoutOpStatut.REFUSEE);
  });

  it('should accept a pending request through the domain store', async () => {
    await expect(store.acceptDemande('op-1')).resolves.toBe('success');

    expect(accept).toHaveBeenCalledWith({ demandeId: 'op-1', typeOp: 'autre' });
    expect(statutOf('op-1')).toBe(DemandeAjoutOpStatut.VALIDEE);
    expect(store.resultsCount()).toBe(5);
  });

  it('should refuse a pending request through the domain store', async () => {
    await expect(store.refuseDemande('op-2')).resolves.toBe('success');

    expect(refuse).toHaveBeenCalledWith('op-2');
    expect(statutOf('op-2')).toBe(DemandeAjoutOpStatut.REFUSEE);
  });

  it('should patch the row before the request is answered', async () => {
    let resolveAccept: (value: { status: string }) => void = () => undefined;
    accept.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveAccept = resolve;
      }),
    );

    const pending = store.acceptDemande('op-1');

    expect(statutOf('op-1')).toBe(DemandeAjoutOpStatut.VALIDEE);

    resolveAccept({ status: 'success' });
    await expect(pending).resolves.toBe('success');
  });

  it('should ignore a second decision while the first one is being sent', async () => {
    let resolveAccept: (value: { status: string }) => void = () => undefined;
    accept.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveAccept = resolve;
      }),
    );

    const pending = store.acceptDemande('op-1');
    await expect(store.refuseDemande('op-1')).resolves.toBe('ignored');

    resolveAccept({ status: 'success' });
    await pending;
    expect(refuse).not.toHaveBeenCalled();
    expect(statutOf('op-1')).toBe(DemandeAjoutOpStatut.VALIDEE);
  });

  it('should ignore a request that is already processed or unknown', async () => {
    await expect(store.acceptDemande('op-4')).resolves.toBe('ignored');
    await expect(store.acceptDemande('unknown')).resolves.toBe('ignored');

    expect(accept).not.toHaveBeenCalled();
  });

  it('should report the failure and leave the reload to the failed event', async () => {
    accept.mockResolvedValueOnce({ status: 'error' });

    await expect(store.acceptDemande('op-3')).resolves.toBe('error');
    await whenStable();

    expect(listLoader).toHaveBeenCalledTimes(1);
  });

  it('should roll the row back by reloading the list on the failed event', async () => {
    accept.mockResolvedValueOnce({ status: 'error' });
    await store.acceptDemande('op-3');
    expect(statutOf('op-3')).toBe(DemandeAjoutOpStatut.VALIDEE);

    TestBed.inject(Dispatcher).dispatch(demandeAjoutEvents.failed());
    await whenStable();

    expect(listLoader).toHaveBeenCalledTimes(2);
    expect(statutOf('op-3')).toBe(DemandeAjoutOpStatut.EN_ATTENTE);
  });

  it('should reload the list when a request is accepted or refused', async () => {
    TestBed.inject(Dispatcher).dispatch(demandeAjoutEvents.accepted());
    await whenStable();

    expect(listLoader).toHaveBeenCalledTimes(2);

    TestBed.inject(Dispatcher).dispatch(demandeAjoutEvents.refused());
    await whenStable();

    expect(listLoader).toHaveBeenCalledTimes(3);
  });
});
