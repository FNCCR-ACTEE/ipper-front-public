import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { ModalService } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { vi } from 'vitest';
import {
  ConsommationEauPdlFacade,
  TERMINATE_EDIT_SUCCESS_MESSAGE,
} from './consommation-eau-pdl.facade';
import { ConsommationEauPdlStore, WaterSaveTarget } from './consommation-eau-pdl.store';
import { ConsommationEauPdlUseCases } from './consommation-eau-pdl.use-cases';
import { WaterHistoryRow } from './consommation-eau-pdl.utils';

describe('ConsommationEauPdlFacade', () => {
  const row = (overrides: Partial<WaterHistoryRow> = {}): WaterHistoryRow => ({
    annee: 2025,
    id: 'b',
    volume: 1940,
    volumeLabel: '1 940',
    detail: '',
    ...overrides,
  });

  const setup = (confirmed = true) => {
    const waterStore = {
      correctYear: vi.fn().mockResolvedValue({ status: 'success' }),
      deleteYears: vi.fn().mockResolvedValue({ status: 'success' }),
    };
    const store = {
      selectedYears: signal([2023, 2024]),
      canWrite: signal(true),
      canDelete: signal(true),
      isEditing: signal(true),
      failedSaves: signal<WaterSaveTarget[]>([]),
      markSaved: vi.fn(),
      markSaveFailed: vi.fn(),
      clearSaveFailure: vi.fn(),
      clearSelection: vi.fn(),
      enterEditMode: vi.fn(),
      leaveEditMode: vi.fn(),
      unit: signal('m³'),
    };
    const notification = { success: vi.fn(), error: vi.fn() };
    const useCases = { openCreate: vi.fn().mockResolvedValue(undefined) };
    TestBed.configureTestingModule({
      providers: [
        ConsommationEauPdlFacade,
        { provide: ConsommationEauPdlStore, useValue: store },
        { provide: ConsommationsEauStore, useValue: waterStore },
        { provide: PdlsStore, useValue: { selectedPdlId: signal('pdl-eau') } },
        { provide: ConsommationEauPdlUseCases, useValue: useCases },
        { provide: NotificationService, useValue: notification },
        {
          provide: ModalService,
          useValue: { open: vi.fn().mockResolvedValue(confirmed) },
        },
      ],
    });
    return {
      facade: TestBed.inject(ConsommationEauPdlFacade),
      waterStore,
      store,
      notification,
      useCases,
    };
  };

  it('should correct an entered year as soon as its value changes', async () => {
    const { facade, waterStore, store } = setup();

    await facade.saveYear(row(), '2 000');

    expect(waterStore.correctYear).toHaveBeenCalledWith({ id: 'b', volume: 2000 });
    expect(store.markSaved).toHaveBeenCalledWith(2025);
  });

  it('should not save an invalid value', async () => {
    const { facade, waterStore, store, notification } = setup();

    await facade.saveYear(row(), '-1');

    expect(waterStore.correctYear).not.toHaveBeenCalled();
    expect(store.markSaveFailed).toHaveBeenCalledWith(2025);
    expect(notification.error).toHaveBeenCalled();
  });

  it('should report a failed save, then clear it when the value is restored', async () => {
    const { facade, waterStore, store } = setup();
    waterStore.correctYear.mockResolvedValue({ status: 'error' });

    await facade.saveYear(row(), '2 000');
    expect(store.markSaveFailed).toHaveBeenCalledWith(2025);
    expect(store.markSaved).not.toHaveBeenCalled();

    await facade.saveYear(row(), '1 940');
    expect(store.clearSaveFailure).toHaveBeenCalledWith(2025);
  });

  it('should confirm the end of the edit mode', async () => {
    const { facade, store, notification } = setup();

    await facade.finishEditing();

    expect(store.leaveEditMode).toHaveBeenCalled();
    expect(notification.success).toHaveBeenCalledWith({
      description: TERMINATE_EDIT_SUCCESS_MESSAGE,
    });
  });

  it('should leave the edit mode without announcing a success after a failed save', async () => {
    const { facade, store, notification } = setup();
    store.failedSaves.set([2025]);

    await facade.finishEditing();

    expect(store.leaveEditMode).toHaveBeenCalled();
    expect(notification.success).not.toHaveBeenCalled();
  });

  it('should wait for the save in progress before ending the edit mode', async () => {
    const { facade, waterStore, store, notification } = setup();
    let resolveSave!: (result: { status: string }) => void;
    waterStore.correctYear.mockReturnValue(
      new Promise((resolve) => {
        resolveSave = resolve;
      }),
    );
    store.markSaveFailed.mockImplementation((target: WaterSaveTarget) =>
      store.failedSaves.set([target]),
    );

    void facade.saveYear(row(), '2 000');
    const finished = facade.finishEditing();
    await Promise.resolve();
    expect(store.leaveEditMode).not.toHaveBeenCalled();

    resolveSave({ status: 'error' });
    await finished;

    expect(store.leaveEditMode).toHaveBeenCalled();
    expect(notification.success).not.toHaveBeenCalled();
  });

  it('should delete the selected years once confirmed', async () => {
    const { facade, waterStore, store, notification } = setup();

    await facade.deleteSelectedYears();

    expect(waterStore.deleteYears).toHaveBeenCalledWith({
      pdlId: 'pdl-eau',
      annees: [2023, 2024],
    });
    expect(store.clearSelection).toHaveBeenCalled();
    expect(notification.success).toHaveBeenCalledWith({
      description: '2 années ont bien été supprimées.',
    });
  });

  it('should keep the years when the deletion is cancelled', async () => {
    const { facade, waterStore } = setup(false);

    await facade.deleteSelectedYears();

    expect(waterStore.deleteYears).not.toHaveBeenCalled();
  });

  it('should open the entry of a consumption', async () => {
    const { facade, useCases } = setup();

    await facade.addConsumption();

    expect(useCases.openCreate).toHaveBeenCalled();
  });
});
