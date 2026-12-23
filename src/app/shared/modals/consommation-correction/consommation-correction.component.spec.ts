import type { MockedObject } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signal, WritableSignal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { CONSOMMATION_REASON } from '@domains/consommations-pdl/consommations-pdl-types';
import { ERROR_MESSAGES } from '@shared/tools/error-messages';
import {
  ConsommationCorrectionFormModel,
  ConsommationCorrectionModalInput,
} from './consommation-correction-form.types';
import { ConsommationCorrectionComponent } from './consommation-correction.component';
import { ModalService } from '../../components/modal/modal.service';

const MODAL_INPUT: ConsommationCorrectionModalInput = {
  periodeLabel: 'Décembre 2025',
  distributor: 'Enedis',
  valeurApi: 4220,
  apiUpdatedAt: '2024-12-02T08:00:00Z',
  unit: 'kWh',
  valeurPrecedente: null,
};

describe('ConsommationCorrectionComponent', () => {
  let fixture: ComponentFixture<ConsommationCorrectionComponent>;
  let modalService: MockedObject<ModalService> & {
    data: ReturnType<typeof signal<unknown>>;
  };

  /** Signal forms : on pilote le modele, pas les champs. */
  const model = (): WritableSignal<ConsommationCorrectionFormModel> =>
    (
      fixture.componentInstance as unknown as {
        model: WritableSignal<ConsommationCorrectionFormModel>;
      }
    ).model;

  const patchModel = async (
    patch: Partial<ConsommationCorrectionFormModel>,
  ): Promise<void> => {
    model().update((current) => ({ ...current, ...patch }));
    await fixture.whenStable();
  };

  const button = (text: string): HTMLButtonElement => {
    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    );
    const found = buttons.find((btn) => btn.textContent?.trim() === text);
    if (!found) throw new Error(`Bouton introuvable : ${text}`);
    return found as HTMLButtonElement;
  };

  /** Erreurs du champ portant cet id, et pas celles des champs voisins. */
  const errorMessagesFor = (inputId: string): string[] => {
    const field = (fixture.nativeElement as HTMLElement)
      .querySelector(`#${inputId}`)
      ?.closest('actee-form-field');
    return Array.from(field?.querySelectorAll('actee-error-message') ?? []).map(
      (el) => el.textContent?.trim() ?? '',
    );
  };

  const consommationErrors = (): string[] => errorMessagesFor('correction-consommation');

  const replacementValue = (): string =>
    (fixture.nativeElement as HTMLElement)
      .querySelector('.value-card--replacement .value-card__value')
      ?.textContent?.trim() ?? '';

  const consommationInput = (): HTMLInputElement =>
    (fixture.nativeElement as HTMLElement).querySelector(
      '#correction-consommation',
    ) as HTMLInputElement;

  /** Saisie reelle dans l'input : estVerifie au passage le cablage [formField]. */
  const fillConsommation = async (value: string): Promise<void> => {
    const input = consommationInput();
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsommationCorrectionComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: ModalService,
          useValue: {
            close: vi.fn().mockName('ModalService.close'),
            data: signal<unknown>(MODAL_INPUT),
          },
        },
      ],
    }).compileComponents();

    modalService = TestBed.inject(ModalService) as MockedObject<ModalService> & {
      data: ReturnType<typeof signal<unknown>>;
    };
    fixture = TestBed.createComponent(ConsommationCorrectionComponent);
    await fixture.whenStable();
  });

  it('should show the telemetered value with its import date', () => {
    const current = (fixture.nativeElement as HTMLElement).querySelector(
      '.value-card--current',
    );

    // U+202F : séparateur de milliers de la locale fr-FR.
    expect(current?.querySelector('.value-card__value')?.textContent?.trim()).toBe(
      '4 220 kWh',
    );
    expect(current?.querySelector('.value-card__helper')?.textContent?.trim()).toBe(
      'importé le 02/12/2024',
    );
  });

  it('should title the substitution block with the row period', () => {
    expect(
      (fixture.nativeElement as HTMLElement)
        .querySelector('.substitution__title')
        ?.textContent?.trim(),
    ).toBe('Substitution pour Décembre 2025');
  });

  describe('replacement card', () => {
    it('should show a dash until a consumption is entered', () => {
      expect(replacementValue()).toBe('- kWh');
    });

    it('should mirror the consumption field in real time', async () => {
      await fillConsommation('3450');

      expect(replacementValue()).toBe('3 450 kWh');
    });

    it('should fall back to a dash on a negative value', async () => {
      await fillConsommation('-1');

      expect(replacementValue()).toBe('- kWh');
    });
  });

  describe('validation', () => {
    it('should refuse a negative consumption with ER_040', async () => {
      await fillConsommation('-1');

      expect(consommationErrors()).toContain(ERROR_MESSAGES['ER_040'].message);
    });

    it('should accept zero', async () => {
      await fillConsommation('0');

      expect(consommationErrors()).toEqual([]);
    });

    it('should refuse more than two decimals with ER_011', async () => {
      await fillConsommation('1.234');

      expect(consommationErrors()).toContain(ERROR_MESSAGES['ER_011'].message);
    });
  });

  describe('Valider', () => {
    it('should stay disabled while nothing is filled', () => {
      expect(button('Valider').disabled).toBe(true);
    });

    it('should stay disabled without the reason', async () => {
      await patchModel({ consommation: '3450', confirmation: true });

      expect(button('Valider').disabled).toBe(true);
    });

    it('should stay disabled without the confirmation checkbox', async () => {
      await patchModel({
        consommation: '3450',
        motif: CONSOMMATION_REASON.METER_ERROR,
      });

      expect(button('Valider').disabled).toBe(true);
    });

    it('should stay disabled while the consumption is invalid', async () => {
      await patchModel({
        consommation: '-1',
        motif: CONSOMMATION_REASON.METER_ERROR,
        confirmation: true,
      });

      expect(button('Valider').disabled).toBe(true);
    });

    it('should close with the correction once everything is filled', async () => {
      await patchModel({
        consommation: '3450',
        motif: CONSOMMATION_REASON.METER_ERROR,
        confirmation: true,
      });

      button('Valider').click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith({
        type: 'close',
        value: { consommation: 3450, reasonKey: CONSOMMATION_REASON.METER_ERROR },
      });
    });
  });

  describe('Annuler', () => {
    it('should close without any value, even after a partial entry', async () => {
      await fillConsommation('3450');

      button('Annuler').click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith();
    });
  });

  describe('row coming from a resolved conflict', () => {
    beforeEach(async () => {
      modalService.data.set({ ...MODAL_INPUT, valeurPrecedente: 900 });
      fixture = TestBed.createComponent(ConsommationCorrectionComponent);
      await fixture.whenStable();
    });

    it('should prefill the consumption with the previous manual value', () => {
      expect(consommationInput().value).toBe('900');
    });

    it('should mirror the prefilled value in the replacement card', () => {
      expect(replacementValue()).toBe('900 kWh');
    });

    it('should leave the reason empty', () => {
      expect(model()().motif).toBe('');
    });

    it('should keep the telemetered value untouched on the left', () => {
      expect(
        (fixture.nativeElement as HTMLElement)
          .querySelector('.value-card--current .value-card__value')
          ?.textContent?.trim(),
      ).toBe('4 220 kWh');
    });

    it('should enable Valider on the prefilled value once the form is complete', async () => {
      await patchModel({
        motif: CONSOMMATION_REASON.METER_ERROR,
        confirmation: true,
      });

      expect(button('Valider').disabled).toBe(false);
    });

    it('should show no error message on the prefilled value', () => {
      expect(consommationErrors()).toEqual([]);
    });

    it('should close with the prefilled value validated as is', async () => {
      await patchModel({
        motif: CONSOMMATION_REASON.METER_ERROR,
        confirmation: true,
      });

      button('Valider').click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith({
        type: 'close',
        value: { consommation: 900, reasonKey: CONSOMMATION_REASON.METER_ERROR },
      });
    });

    it('should close with the new correction', async () => {
      await patchModel({
        consommation: '4210',
        motif: CONSOMMATION_REASON.METER_ERROR,
        confirmation: true,
      });

      button('Valider').click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith({
        type: 'close',
        value: { consommation: 4210, reasonKey: CONSOMMATION_REASON.METER_ERROR },
      });
    });

    it('should close without any value on Annuler', async () => {
      await fillConsommation('4210');

      button('Annuler').click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith();
    });
  });
});
