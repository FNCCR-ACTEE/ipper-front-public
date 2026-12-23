import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  ConsommationEauAnnee,
  ConsommationsEauResponse,
} from '@domains/consommations-eau/consommations-eau.models';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import { OpStore } from '@domains/op/op.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { ConsommationEauPdlStore } from './consommation-eau-pdl.store';

describe('ConsommationEauPdlStore', () => {
  const items: ConsommationEauAnnee[] = [
    { annee: 2024, id: null, volume: null, saisieUserName: null, saisieAt: null },
    { annee: 2025, id: 'b', volume: 1940, saisieUserName: 'A', saisieAt: '2026-01-15' },
  ];

  const setup = (permissions = { write: true }) => {
    const historyValue = signal<ConsommationsEauResponse | undefined>({
      items,
      total: 2,
    });
    const createYearsIsPending = signal(false);
    TestBed.configureTestingModule({
      providers: [
        ConsommationEauPdlStore,
        {
          provide: ConsommationsEauStore,
          useValue: {
            historyValue,
            createYearsIsPending,
            correctYearIsPending: signal(false),
            deleteYearsIsPending: signal(false),
          },
        },
        { provide: PdlsStore, useValue: {} },
        { provide: OpStore, useValue: { selectedOpId: signal('op') } },
        {
          provide: AuthenticationStore,
          useValue: {
            hasPermissions: (_module: string, action: string) =>
              action === 'write' ? permissions.write : true,
          },
        },
      ],
    });
    return { store: TestBed.inject(ConsommationEauPdlStore), createYearsIsPending };
  };

  it('should list and count the entered years only, the chart keeping the empty ones', () => {
    const { store } = setup();

    expect(store.unit()).toBe('m³');
    expect(store.resultCount()).toBe(1);
    expect(store.rows().map((row) => row.id)).toEqual(['2025']);
    expect(store.chartTitle()).toBe(
      "Comparaison de la consommation annuelle d'eau (en m³)",
    );
    expect(store.chartEmptyYears()).toEqual(['2024']);
  });

  it('should only edit with the write permission', () => {
    const readOnly = setup({ write: false }).store;
    readOnly.enterEditMode();

    expect(readOnly.isEditing()).toBe(false);
  });

  it('should toggle the selected years and clear them when leaving the edit mode', () => {
    const { store } = setup();
    store.enterEditMode();
    store.toggleYearSelection(2025);
    store.toggleYearSelection(2023);
    store.toggleYearSelection(2023);

    expect(store.isYearSelected(2025)).toBe(true);
    expect(store.selectedCount()).toBe(1);

    store.leaveEditMode();
    expect(store.selectedCount()).toBe(0);
    expect(store.isEditing()).toBe(false);
  });

  it('should report the save state of the edit mode', () => {
    const { store, createYearsIsPending } = setup();
    store.enterEditMode();
    expect(store.saveState()).toBe('idle');
    expect(store.minutesSinceLastSave()).toBeNull();

    createYearsIsPending.set(true);
    expect(store.saveState()).toBe('saving');

    createYearsIsPending.set(false);
    store.markSaved();
    expect(store.saveState()).toBe('saved');
    expect(store.minutesSinceLastSave()).toBe(0);
  });

  it('should stay in error until every failed save is solved', () => {
    const { store } = setup();
    store.enterEditMode();
    store.markSaveFailed(2025);
    store.markSaveFailed(2024);

    store.markSaved(2024);
    expect(store.saveState()).toBe('error');

    store.clearSaveFailure(2025);
    expect(store.saveState()).toBe('saved');
  });
});
