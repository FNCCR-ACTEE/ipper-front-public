import type { MockedObject } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { CONSOMMATION_SOURCE } from '@domains/consommations-pdl/consommations-pdl-types';
import { ConsommationConflitComponent } from './consommation-conflit.component';
import { ConsommationConflitModalInput } from './consommation-conflit.types';
import { ModalService } from '../../components/modal/modal.service';

const MODAL_INPUT: ConsommationConflitModalInput = {
  periodeLabel: 'novembre 2025',
  distributor: 'Enedis',
  unit: 'kWh',
  manuelle: { valeur: 6430, date: '2026-06-12T09:00:00Z' },
  api: { valeur: 6500, date: '2025-12-04T04:00:00Z' },
};

describe('ConsommationConflitComponent', () => {
  let fixture: ComponentFixture<ConsommationConflitComponent>;
  let modalService: MockedObject<ModalService> & {
    data: ReturnType<typeof signal<unknown>>;
  };

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;

  const cards = (): HTMLElement[] =>
    Array.from(el().querySelectorAll('actee-button-card'));

  const cardButton = (index: number): HTMLButtonElement =>
    cards()[index].querySelector('button') as HTMLButtonElement;

  const normalize = (value: string | null | undefined): string =>
    value?.replace(/\s+/g, ' ').trim() ?? '';

  const textOf = (root: Element, selector: string): string =>
    normalize(root.querySelector(selector)?.textContent);

  const impact = (): string => textOf(el(), '.choice__impact [acteeInfoboxContent]');

  const button = (text: string): HTMLButtonElement => {
    const found = Array.from(el().querySelectorAll('.modal-footer button')).find(
      (btn) => btn.textContent?.trim() === text,
    );
    if (!found) throw new Error(`Bouton introuvable : ${text}`);
    return found as HTMLButtonElement;
  };

  const select = async (index: number): Promise<void> => {
    cardButton(index).click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsommationConflitComponent],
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
    fixture = TestBed.createComponent(ConsommationConflitComponent);
    await fixture.whenStable();
  });

  it('should name the distributor in the alert', () => {
    expect(textOf(el(), '[acteeInfoboxTitle]')).toBe(
      'Enedis a transmis un relevé après votre saisie manuelle.',
    );
  });

  describe('cards', () => {
    it('should show the manual entry with its date and tag', () => {
      const card = cards()[0];

      expect(textOf(card, '.choice-card__value')).toBe('6 430 kWh');
      expect(textOf(card, '.choice-card__date')).toBe('Saisi le 12/06/2026');
      expect(textOf(card, 'actee-badge')).toBe('Saisie manuelle avant relevé');
    });

    it('should show the telemetered value with its date and tag', () => {
      const card = cards()[1];

      expect(textOf(card, '.choice-card__value')).toBe('6 500 kWh');
      expect(textOf(card, '.choice-card__date')).toBe('Reçu le 04/12/2025');
      expect(textOf(card, 'actee-badge')).toBe('Relevé Enedis');
    });

    // WCAG 2.5.3 : pas d'`aria-label` sur les cartes, sinon le nom accessible ne
    // contiendrait plus le libellé visible du tag.
    it('should build each accessible name from the visible content', () => {
      const names = cards().map((card) =>
        normalize(card.querySelector('button')?.textContent),
      );

      expect(
        cards().every(
          (card) => !card.querySelector('button')?.hasAttribute('aria-label'),
        ),
      ).toBe(true);
      expect(names).toEqual([
        '6 430 kWh Saisi le 12/06/2026 Saisie manuelle avant relevé',
        '6 500 kWh Reçu le 04/12/2025 Relevé Enedis',
      ]);
    });

    it('should leave the icon slot empty, as the :empty override relies on it', () => {
      const slots = cards().map(
        (card) => card.querySelector('[data-testid="icon-slot"]')?.childNodes.length,
      );

      expect(slots).toEqual([0, 0]);
    });

    it('should fall back to a dash when a value is missing', async () => {
      modalService.data.set({
        ...MODAL_INPUT,
        manuelle: { valeur: null, date: null },
      } satisfies ConsommationConflitModalInput);
      await fixture.whenStable();

      expect(textOf(cards()[0], '.choice-card__value')).toBe('- kWh');
      expect(textOf(cards()[0], '.choice-card__date')).toBe('date inconnue');
    });
  });

  describe('selection', () => {
    it('should press neither card before a choice is made', () => {
      expect(cards().map((card) => card.classList.contains('active'))).toEqual([
        false,
        false,
      ]);
      expect(impact()).toBe('');
    });

    it('should press only the chosen card', async () => {
      await select(1);

      expect(cardButton(0).getAttribute('aria-pressed')).toBe('false');
      expect(cardButton(1).getAttribute('aria-pressed')).toBe('true');
    });

    it('should move the selection when the other card is clicked', async () => {
      await select(0);
      await select(1);

      expect(cardButton(0).getAttribute('aria-pressed')).toBe('false');
      expect(cardButton(1).getAttribute('aria-pressed')).toBe('true');
    });

    it('should announce the impact block when it appears', async () => {
      await select(0);

      expect(el().querySelector('.choice__impact')?.getAttribute('role')).toBe('status');
    });

    it('should describe the impact of keeping the manual entry', async () => {
      await select(0);

      expect(impact()).toBe(
        'Une correction manuelle fixe la valeur à 6 430 kWh pour novembre 2025. ' +
          "La donnée d'origine Enedis (6 500 kWh) reste archivée et accessible.",
      );
    });

    it('should describe the impact of keeping the telemetered value', async () => {
      await select(1);

      expect(impact()).toBe(
        'La valeur de 6 500 kWh est retenue pour novembre 2025. ' +
          "Votre saisie initiale de 6 430 kWh est conservée dans l'historique de l'application.",
      );
    });
  });

  describe('Confirmer', () => {
    it('should stay disabled while no card is selected', () => {
      expect(button('Confirmer').disabled).toBe(true);
    });

    it('should close with the manual source once the left card is selected', async () => {
      await select(0);

      button('Confirmer').click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith({
        type: 'close',
        value: { sourceRetenue: CONSOMMATION_SOURCE.MANUAL },
      });
    });

    it('should close with the api source once the right card is selected', async () => {
      await select(1);

      button('Confirmer').click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith({
        type: 'close',
        value: { sourceRetenue: CONSOMMATION_SOURCE.API },
      });
    });
  });

  describe('Annuler', () => {
    it('should close without any value, even after a selection', async () => {
      await select(0);

      button('Annuler').click();
      await fixture.whenStable();

      expect(modalService.close).toHaveBeenCalledWith();
    });
  });
});
