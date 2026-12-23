import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { selectableYears } from '@domains/consommations-eau/form/consommation-eau-saisie.utils';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ConsommationEauSaisieFormService } from '@domains/consommations-eau/form/consommation-eau-saisie.service';
import { ConsommationsEauStore } from '@domains/consommations-eau/consommations-eau.store';
import { ModalService } from '@shared/components/modal/modal.service';
import { NotificationService } from '@shared/components/notification/notification.service';
import { SaisieConsommationEauModalComponent } from './saisie-consommation-eau-modal.component';
import { SaisieConsommationEauFacade } from '../../saisie-consommation-eau.facade';
import { SaisieConsommationEauStore } from '../../saisie-consommation-eau.store';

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

describe('SaisieConsommationEauModalComponent', () => {
  const currentYear = new Date().getFullYear();
  let fixture: ComponentFixture<SaisieConsommationEauModalComponent>;
  let testing: ReturnType<typeof saisieConsommationEauTestingProviders>;

  const element = (): HTMLElement => fixture.nativeElement;
  const button = (label: string): HTMLButtonElement =>
    [...element().querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === label,
    ) as HTMLButtonElement;
  const rows = () => element().querySelectorAll('[data-test="saisie-eau-row"]');

  const render = async (enteredYears: number[]) => {
    testing = saisieConsommationEauTestingProviders();
    testing.consommationsEauStore.enteredYears.set(enteredYears);
    await TestBed.configureTestingModule({
      imports: [SaisieConsommationEauModalComponent],
      providers: [
        ...testing.providers,
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    }).compileComponents();
    await TestBed.inject(SaisieConsommationEauFacade).open('pdl-1');
    fixture = TestBed.createComponent(SaisieConsommationEauModalComponent);
    await fixture.whenStable();
  };

  describe('on a first entry', () => {
    beforeEach(() => render([]));

    it('lists the 5 last years with a volume field in m³', () => {
      expect(rows()).toHaveLength(5);
      expect(rows()[0].textContent).toContain(`${currentYear}`);
      expect(rows()[4].textContent).toContain(`${currentYear - 4}`);
      expect(rows()[0].textContent).toContain('m³');
      expect(element().textContent).toContain(
        'Laissez vide une année que vous ne connaissez pas.',
      );
    });

    it('greys « Valider » until a value is entered', async () => {
      expect(button('Valider').disabled).toBe(true);

      const input = rows()[2].querySelector('input') as HTMLInputElement;
      input.value = '1250';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      expect(button('Valider').disabled).toBe(false);
    });

    it('adds the next older year', async () => {
      button('Ajouter une année').click();
      await fixture.whenStable();

      expect(rows()).toHaveLength(6);
      expect(rows()[5].textContent).toContain(`${currentYear - 5}`);
    });

    it('offers Annuler and Valider only', () => {
      const footer = element().querySelector('.modal-footer');
      expect(footer?.querySelectorAll('button')).toHaveLength(2);
      expect(element().textContent).not.toContain('Valider et ajouter');
      expect(element().textContent).not.toContain('Mois');
    });

    it('shows the refusal under the line concerned', async () => {
      testing.consommationsEauStore.createYears.mockResolvedValue({
        status: 'error',
        error: refusedLineError(2, 'L’année est déjà saisie.'),
      });
      const input = rows()[2].querySelector('input') as HTMLInputElement;
      input.value = '1250';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      await TestBed.inject(SaisieConsommationEauFacade).save();
      await fixture.whenStable();

      expect(rows()[2].textContent).toContain('L’année est déjà saisie.');
      expect(element().querySelectorAll('actee-error-message')).toHaveLength(1);
    });

    it('greys « Valider » when the history fails to reload', async () => {
      const input = rows()[0].querySelector('input') as HTMLInputElement;
      input.value = '1250';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(button('Valider').disabled).toBe(false);

      testing.consommationsEauStore.entryHistoryError.set(new Error('réseau'));
      await fixture.whenStable();

      expect(rows()).toHaveLength(0);
      expect(button('Valider').disabled).toBe(true);
    });

    it('closes without recording on « Annuler »', () => {
      button('Annuler').click();

      expect(testing.modal.close).toHaveBeenCalled();
      expect(testing.consommationsEauStore.createYears).not.toHaveBeenCalled();
    });
  });

  it('tells that every year is entered instead of offering a row', async () => {
    await render(selectableYears(currentYear));

    expect(rows()).toHaveLength(0);
    expect(element().textContent).toContain('Toutes les années sont déjà saisies.');
    expect(button('Valider').disabled).toBe(true);
  });

  describe('with a history', () => {
    beforeEach(() => render([currentYear]));

    it('proposes the last year not entered, with its required fields', () => {
      expect(rows()).toHaveLength(1);
      expect(rows()[0].querySelector('actee-select-input')?.textContent).toContain(
        `${currentYear - 1}`,
      );
      expect(element().textContent).toContain('Les champs marqués d’un');
      expect(element().textContent).toContain(
        'Pour corriger une valeur, passez par l’onglet Historique.',
      );
      expect(button('Valider').disabled).toBe(true);
    });

    it('adds then removes a row', async () => {
      button('Ajouter une autre année').click();
      await fixture.whenStable();
      expect(rows()).toHaveLength(2);

      (
        rows()[0].querySelector('button[aria-label^="Retirer"]') as HTMLButtonElement
      ).click();
      await fixture.whenStable();

      expect(rows()).toHaveLength(1);
      expect(rows()[0].querySelector('actee-select-input')?.textContent).toContain(
        `${currentYear - 2}`,
      );
    });
  });
});
