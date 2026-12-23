import { ApplicationRef, provideZonelessChangeDetection, resource } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dispatcher } from '@ngrx/signals/events';
import type { Mock } from 'vitest';
import { AdminDemandesAccesApiService } from '@domains/admin/demandes-acces/demandes-acces.api';
import { demandeAccesEvents } from '@domains/admin/demandes-acces/demandes-acces.events';
import { privateDemandesAccesFixture } from '@domains/admin/demandes-acces/demandes-acces.fixture';
import { DemandeAcces } from '@domains/admin/demandes-acces/demandes-acces.models';
import { SortDirection } from '@shared/types/filter-sort.types';
import {
  DEMANDE_AJOUT_COLUMNS,
  DEMANDES_AJOUTS_TABS,
  DemandeAjoutOpStatut,
} from './demandes-ajouts.model';
import { DemandesAjoutsPrivesStore } from './demandes-ajouts-prives.store';
import { DemandesAjoutsTabsStore } from './demandes-ajouts-tabs.store';

describe('DemandesAjoutsPrivesStore', () => {
  let store: InstanceType<typeof DemandesAjoutsPrivesStore>;
  let createListResource: Mock;
  let listLoader: Mock;

  const whenStable = () => TestBed.inject(ApplicationRef).whenStable();

  beforeEach(async () => {
    listLoader = vi
      .fn()
      .mockName('listLoader')
      .mockImplementation(async () => privateDemandesAccesFixture.items);
    createListResource = vi
      .fn()
      .mockName('AdminDemandesAccesApiService.createListResource')
      .mockImplementation(() =>
        resource<DemandeAcces[], unknown>({
          loader: () => listLoader(),
          defaultValue: [],
        }),
      );

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        DemandesAjoutsPrivesStore,
        { provide: AdminDemandesAccesApiService, useValue: { createListResource } },
      ],
    });
    store = TestBed.inject(DemandesAjoutsPrivesStore);
    await whenStable();
  });

  it('should create the list resource of private organisation requests', () => {
    expect(createListResource).toHaveBeenCalledWith('private');
    expect(listLoader).toHaveBeenCalledTimes(1);
    expect(store.resultsCount()).toBe(5);
  });

  it('should remember the private tab as the last visited one', () => {
    expect(TestBed.inject(DemandesAjoutsTabsStore).lastTab()).toBe(
      DEMANDES_AJOUTS_TABS.PRIVES,
    );
  });

  it('should display one row per request even for the same user', () => {
    const rowsOfUser = store.rows().filter((row) => row.userId === 'user-10');

    expect(rowsOfUser).toHaveLength(2);
    expect(rowsOfUser.map((row) => row.collectivite)).toEqual([
      'Toulouse Métropole',
      'VILLE DE BLAGNAC',
    ]);
  });

  it('should label the role and fall back to a dash while pending', () => {
    expect(store.rows().find((row) => row.id === 'priv-5')?.roleLabel).toBe('Lecteur');
    expect(store.rows().find((row) => row.id === 'priv-1')?.roleLabel).toBe('-');
  });

  it('should search by siren with or without spaces', () => {
    store.setSearchQuery('243 400 017');

    expect(store.rows().map((row) => row.id)).toEqual(['priv-3']);
  });

  it('should search by collectivity name regardless of case and accents', () => {
    store.setSearchQuery('toulouse');

    expect(store.rows().map((row) => row.id)).toEqual(['priv-1', 'priv-4']);
    expect(store.resultsCount()).toBe(2);
  });

  it('should filter by status', () => {
    store.setStatutFilter(DemandeAjoutOpStatut.REFUSEE);

    expect(store.rows().map((row) => row.id)).toEqual(['priv-4']);
  });

  it('should sort by request date descending', () => {
    store.setSimpleSorting({
      active: DEMANDE_AJOUT_COLUMNS.date,
      direction: SortDirection.DESC,
    });

    expect(store.rows()[0].id).toBe('priv-5');
    expect(store.rows().at(-1)?.id).toBe('priv-1');
  });

  it('should sort by role label', () => {
    store.setSimpleSorting({
      active: DEMANDE_AJOUT_COLUMNS.roles,
      direction: SortDirection.ASC,
    });

    expect(store.rows()[0].roleLabel).toBe('-');
    expect(store.rows().at(-1)?.roleLabel).toBe('Lecteur');
  });

  it('should reload the list when a request is accepted or refused', async () => {
    TestBed.inject(Dispatcher).dispatch(demandeAccesEvents.accepted());
    await whenStable();

    expect(listLoader).toHaveBeenCalledTimes(2);
  });
});
