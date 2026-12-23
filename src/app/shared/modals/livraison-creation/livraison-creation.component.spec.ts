import type { MockedObject } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { signal } from '@angular/core';
import { ERROR_MESSAGES } from '@shared/tools/error-messages';
import { LivraisonCreationComponent } from './livraison-creation.component';
import { ModalService } from '../../components/modal/modal.service';
import { LivraisonModalAction, LivraisonModalInput } from './livraison-form.types';

describe('LivraisonCreationComponent', () => {
  let fixture: ComponentFixture<LivraisonCreationComponent>;
  let modalService: MockedObject<ModalService> & {
    data: ReturnType<typeof signal<unknown>>;
  };

  const mockModalInput: LivraisonModalInput = {
    typeEnergie: 'fioul_domestique',
    defaultUnit: 'litre',
    unitOptions: [
      { value: 'litre', label: 'L' },
      { value: 'kwh', label: 'kWh' },
    ],
  };

  const getButton = (text: string): HTMLButtonElement => {
    const compiled = fixture.nativeElement as HTMLElement;
    const buttons = compiled.querySelectorAll('button');
    return Array.from(buttons).find((btn) =>
      btn.textContent?.includes(text),
    ) as HTMLButtonElement;
  };

  const getInput = (ariaLabel: string): HTMLInputElement => {
    const compiled = fixture.nativeElement as HTMLElement;
    const input = compiled.querySelector<HTMLInputElement>(
      `input[aria-label="${ariaLabel}"]`,
    );
    if (!input) throw new Error(`Input introuvable : aria-label="${ariaLabel}"`);
    return input;
  };

  const fillInput = async (ariaLabel: string, value: string): Promise<void> => {
    const input = getInput(ariaLabel);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  };

  const fillDateInput = async (value: string): Promise<void> => {
    const compiled = fixture.nativeElement as HTMLElement;
    const dateInput = compiled.querySelector(
      'actee-input-datepicker input',
    ) as HTMLInputElement;
    dateInput.value = value;
    dateInput.dispatchEvent(new Event('input'));
    dateInput.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  };

  const getErrorMessages = (): string[] => {
    const compiled = fixture.nativeElement as HTMLElement;
    const errorElements = compiled.querySelectorAll('actee-error-message');
    return Array.from(errorElements).map((el) => el.textContent?.trim() ?? '');
  };

  beforeEach(async () => {
    const dataSignal = signal<unknown>(mockModalInput);
    const modalServiceSpy = {
      ...{
        close: vi.fn().mockName('ModalService.close'),
      },
      data: dataSignal,
    };

    await TestBed.configureTestingModule({
      imports: [LivraisonCreationComponent],
      providers: [
        { provide: ModalService, useValue: modalServiceSpy },
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    }).compileComponents();

    modalService = TestBed.inject(ModalService) as MockedObject<ModalService> & {
      data: ReturnType<typeof signal<unknown>>;
    };
    fixture = TestBed.createComponent(LivraisonCreationComponent);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  describe("Boutons d'action", () => {
    it('should have Valider button disabled when form is invalid', async () => {
      const validerButton = getButton('Valider');

      expect(validerButton?.disabled).toBe(true);
    });

    it('should have Valider et ajouter button disabled when form is invalid', async () => {
      const validerEtAjouterButton = getButton('Valider et ajouter');

      expect(validerEtAjouterButton?.disabled).toBe(true);
    });
  });

  describe('Action Annuler', () => {
    it('should call modalService.close without arguments when clicking Annuler', async () => {
      const annulerButton = getButton('Annuler');

      annulerButton.click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith();
    });
  });

  describe('Validation du formulaire', () => {
    it('should not call modalService.close when clicking Valider with invalid form', async () => {
      const validerButton = getButton('Valider');

      validerButton.click();
      await fixture.whenStable();

      expect(modalService.close).not.toHaveBeenCalled();
    });

    it('should call modalService.close with validate action when form is valid', async () => {
      await fillDateInput('15/01/2024');
      await fillInput('Quantité livrée', '100');
      await fixture.whenStable();

      const validerButton = getButton('Valider');
      validerButton.click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith({
        type: 'close',
        value: {
          action: LivraisonModalAction.Validate,
          data: expect.objectContaining({
            quantiteLivree: 100,
            unite: 'litre',
            coutTTC: null,
          }),
        },
      });
    });
  });

  describe('Valider et ajouter', () => {
    it('should not call modalService.close when clicking Valider et ajouter with invalid form', async () => {
      const validerEtAjouterButton = getButton('Valider et ajouter');

      validerEtAjouterButton.click();
      await fixture.whenStable();

      expect(modalService.close).not.toHaveBeenCalled();
    });

    it('should call modalService.close with validateAndAdd action when form is valid', async () => {
      await fillDateInput('15/01/2024');
      await fillInput('Quantité livrée', '100');
      await fixture.whenStable();

      const validerEtAjouterButton = getButton('Valider et ajouter');
      validerEtAjouterButton.click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith({
        type: 'close',
        value: {
          action: LivraisonModalAction.ValidateAndAdd,
          data: expect.objectContaining({
            quantiteLivree: 100,
            unite: 'litre',
            coutTTC: null,
          }),
        },
      });
    });
  });

  describe('Validation des champs', () => {
    it('should display error message when quantiteLivree is negative', async () => {
      await fillInput('Quantité livrée', '-10');

      const errorMessages = getErrorMessages();
      expect(errorMessages).toContain(ERROR_MESSAGES['ER_010'].message);
    });

    it('should display error message when stockAvantLivraison is negative', async () => {
      await fillInput('Stock avant livraison', '-5');

      const errorMessages = getErrorMessages();
      expect(errorMessages).toContain(ERROR_MESSAGES['ER_010'].message);
    });

    it('should have valid form when all required fields are filled correctly', async () => {
      await fillDateInput('15/01/2024');
      await fillInput('Quantité livrée', '100');
      await fixture.whenStable();

      const validerButton = getButton('Valider');
      expect(validerButton?.disabled).toBe(false);
    });
  });
});
