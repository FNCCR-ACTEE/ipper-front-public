import { TestBed } from '@angular/core/testing';
import { getMessageError } from '@shared/tools/error-messages';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ConsommationEauSaisieFormService } from '@domains/consommations-eau/form/consommation-eau-saisie.service';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import { ModalService } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { SaisieConsommationEauModalComponent } from './ui/saisie-consommation-eau-modal/saisie-consommation-eau-modal.component';
import { SaisieConsommationEauFacade } from './saisie-consommation-eau.facade';
import { SaisieConsommationEauStore } from './saisie-consommation-eau.store';

function saisieConsommationEauTestingProviders() {
  const consommationsEauStore = {
    enteredYears: signal<number[]>([]),
    entryHistoryIsLoading: signal(false),
    entryHistoryError: signal<unknown>(undefined),
    createYearsIsPending: signal(false),
    loadEntryHistory: vi.fn().mockResolvedValue(undefined),
    createYears: vi.fn(),
  };
  const modal = {
    open: vi.fn().mockResolvedValue(undefined),
    close: vi.fn(),
    data: signal(undefined),
  };
  const notification = { success: vi.fn(), error: vi.fn() };
  return {
    consommationsEauStore,
    modal,
    notification,
    providers: [
      SaisieConsommationEauFacade,
      SaisieConsommationEauStore,
      ConsommationEauSaisieFormService,
      { provide: ConsommationsEauStore, useValue: consommationsEauStore },
      { provide: ModalService, useValue: modal },
      { provide: NotificationService, useValue: notification },
    ],
  };
}

function refusedLineError(index: number, message: string): HttpErrorResponse {
  return new HttpErrorResponse({
    status: 422,
    error: {
      message: 'Saisie refusée',
      detail: [
        {
          type: 'annee_deja_saisie',
          loc: ['body', 'annees', index, 'annee'],
          msg: message,
        },
      ],
    },
  });
}

describe('SaisieConsommationEauFacade', () => {
  const currentYear = new Date().getFullYear();

  const setup = () => {
    const testing = saisieConsommationEauTestingProviders();
    TestBed.configureTestingModule({ providers: testing.providers });
    return { ...testing, facade: TestBed.inject(SaisieConsommationEauFacade) };
  };

  it('loads the history of the meter and opens the water entry', async () => {
    const { facade, consommationsEauStore, modal } = setup();

    await facade.open('pdl-1');

    expect(consommationsEauStore.loadEntryHistory).toHaveBeenCalledWith('pdl-1');
    expect(modal.open).toHaveBeenCalledWith(
      expect.objectContaining({
        component: SaisieConsommationEauModalComponent,
        title: 'Ajouter une consommation d’eau',
      }),
    );
    expect(
      facade.form
        .rows()
        .value()
        .some((row) => row.annee === currentYear - 1),
    ).toBe(true);
  });

  it('builds the rows only once the history of the meter is loaded', async () => {
    const { facade, consommationsEauStore } = setup();
    let finishLoading = (): void => undefined;
    consommationsEauStore.loadEntryHistory.mockReturnValue(
      new Promise<void>((resolve) => (finishLoading = resolve)),
    );

    const opening = facade.open('pdl-1');
    await Promise.resolve();
    expect(facade.isReady()).toBe(false);

    consommationsEauStore.enteredYears.set([currentYear]);
    finishLoading();
    await opening;

    expect(facade.isReady()).toBe(true);
    expect(facade.isFirstEntry()).toBe(false);
  });

  it('records every filled year, announces them and closes', async () => {
    const { facade, consommationsEauStore, modal, notification } = setup();
    consommationsEauStore.createYears.mockResolvedValue({
      status: 'success',
      value: {},
    });
    await facade.open('pdl-1');
    facade.form.rows[0].volume().value.set('100');
    facade.form.rows[2].volume().value.set('80');

    await facade.save();

    expect(consommationsEauStore.createYears).toHaveBeenCalledWith({
      pdlId: 'pdl-1',
      annees: [
        { annee: currentYear, volume: 100 },
        { annee: currentYear - 1, volume: null },
        { annee: currentYear - 2, volume: 80 },
        { annee: currentYear - 3, volume: null },
        { annee: currentYear - 4, volume: null },
      ],
    });
    expect(notification.success).toHaveBeenCalledWith({
      description: `Les consommations ${currentYear - 2} et ${currentYear} ont été ajoutées avec succès.`,
    });
    expect(modal.close).toHaveBeenCalled();
  });

  it('records nothing while no value is entered', async () => {
    const { facade, consommationsEauStore } = setup();
    await facade.open('pdl-1');

    await facade.save();

    expect(consommationsEauStore.createYears).not.toHaveBeenCalled();
  });

  it('points each refused line, keeps the window open and records nothing', async () => {
    const { facade, consommationsEauStore, modal, notification } = setup();
    consommationsEauStore.createYears.mockResolvedValue({
      status: 'error',
      error: refusedLineError(1, 'L’année est déjà saisie.'),
    });
    await facade.open('pdl-1');
    facade.form.rows[1].volume().value.set('12');

    await facade.save();

    expect(facade.form.rows[1].volume().errors()[0].message).toBe(
      'L’année est déjà saisie.',
    );
    expect(notification.error).toHaveBeenCalledWith({
      description: expect.stringContaining('corrigez les lignes signalées'),
    });
    expect(modal.close).not.toHaveBeenCalled();
  });

  it('lets a first entry be saved again once the refused volume is cleared', async () => {
    const { facade, consommationsEauStore } = setup();
    consommationsEauStore.createYears.mockResolvedValue({
      status: 'error',
      error: refusedLineError(0, 'L’année est déjà saisie.'),
    });
    await facade.open('pdl-1');
    facade.form.rows[0].volume().value.set('12');
    facade.form.rows[1].volume().value.set('15');

    await facade.save();
    consommationsEauStore.enteredYears.set([currentYear]);
    expect(facade.form().invalid()).toBe(true);

    facade.form.rows[0].volume().value.set('');

    expect(facade.form().invalid()).toBe(false);
  });

  it('points the year of a refused line when the meter has a history', async () => {
    const { facade, consommationsEauStore } = setup();
    consommationsEauStore.enteredYears.set([currentYear - 1]);
    consommationsEauStore.createYears.mockResolvedValue({
      status: 'error',
      error: refusedLineError(0, 'L’année est déjà saisie.'),
    });
    await facade.open('pdl-1');
    facade.form.rows[0].volume().value.set('12');

    await facade.save();

    expect(facade.form.rows[0].annee().errors()[0].message).toBe(
      'L’année est déjà saisie.',
    );
  });

  it('warns when the API fails without pointing a line', async () => {
    const { facade, consommationsEauStore, notification } = setup();
    consommationsEauStore.createYears.mockResolvedValue({
      status: 'error',
      error: new Error('réseau'),
    });
    await facade.open('pdl-1');
    facade.form.rows[0].volume().value.set('12');

    await facade.save();

    expect(notification.error).toHaveBeenCalledWith({
      description: getMessageError('ER_001'),
    });
  });

  it('closes without recording on cancel', () => {
    const { facade, modal, consommationsEauStore } = setup();

    facade.cancel();

    expect(modal.close).toHaveBeenCalled();
    expect(consommationsEauStore.createYears).not.toHaveBeenCalled();
  });
});
