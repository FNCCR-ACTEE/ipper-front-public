import type { MockedObject } from 'vitest';
import {
  ComponentFixture,
  TestBed,
  ComponentFixtureAutoDetect,
} from '@angular/core/testing';
import { signal } from '@angular/core';
import {
  ConfirmDeleteEntityComponent,
  ConfirmDeleteEntityData,
} from './confirm-delete-entity.component';
import { ModalService } from '../../components/modal/modal.service';

describe('ConfirmDeleteEntityComponent', () => {
  let component: ConfirmDeleteEntityComponent;
  let fixture: ComponentFixture<ConfirmDeleteEntityComponent>;
  let modalService: MockedObject<ModalService> & {
    data: ReturnType<typeof signal<unknown>>;
  };

  const defaultData: ConfirmDeleteEntityData = {
    message: 'Êtes-vous sûr(e) de vouloir supprimer cet élément ?',
  };

  function setupTest(data: ConfirmDeleteEntityData | undefined = defaultData): void {
    TestBed.resetTestingModule();

    const dataSignal = signal<unknown>(data);
    const modalServiceSpy = {
      ...{
        close: vi.fn().mockName('ModalService.close'),
      },
      data: dataSignal,
    };

    TestBed.configureTestingModule({
      imports: [ConfirmDeleteEntityComponent],
      providers: [
        { provide: ModalService, useValue: modalServiceSpy },
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    });

    modalService = TestBed.inject(ModalService) as MockedObject<ModalService> & {
      data: ReturnType<typeof signal<unknown>>;
    };
    fixture = TestBed.createComponent(ConfirmDeleteEntityComponent);
    component = fixture.componentInstance;
  }

  describe('avec les données par défaut', () => {
    beforeEach(async () => {
      setupTest();
      await fixture.whenStable();
    });

    it('should create', () => {
      expect(component).toBeTruthy();
    });

    describe('message()', () => {
      it('should return the message from modal service data', () => {
        expect(component['message']()).toBe(
          'Êtes-vous sûr(e) de vouloir supprimer cet élément ?',
        );
      });
    });

    describe('cancelLabel()', () => {
      it('should return default cancel label "Annuler"', () => {
        expect(component['cancelLabel']()).toBe('Annuler');
      });
    });

    describe('confirmLabel()', () => {
      it('should return default confirm label "Confirmer"', () => {
        expect(component['confirmLabel']()).toBe('Confirmer');
      });
    });

    describe('close()', () => {
      it('should call modalService.close with value true when confirmed', () => {
        component['close'](true);

        expect(modalService.close).toHaveBeenCalledWith({
          type: 'close',
          value: true,
        });
      });

      it('should call modalService.close with value false when cancelled', () => {
        component['close'](false);

        expect(modalService.close).toHaveBeenCalledWith({
          type: 'close',
          value: false,
        });
      });
    });

    describe('template', () => {
      it('should display the message in an alert role element', () => {
        const messageElement = fixture.nativeElement.querySelector('[role="alert"]');

        expect(messageElement.textContent.trim()).toBe(
          'Êtes-vous sûr(e) de vouloir supprimer cet élément ?',
        );
      });

      it('should have an actions group with aria-label', () => {
        const actionsGroup = fixture.nativeElement.querySelector(
          '[role="group"][aria-label="Actions de confirmation"]',
        );

        expect(actionsGroup).toBeTruthy();
      });

      it('should display default cancel button label', () => {
        const buttons = fixture.nativeElement.querySelectorAll(
          '[role="group"] actee-button',
        );
        const cancelButton = buttons[0];

        expect(cancelButton.textContent.trim()).toBe('Annuler');
      });

      it('should display default confirm button label', () => {
        const buttons = fixture.nativeElement.querySelectorAll(
          '[role="group"] actee-button',
        );
        const confirmButton = buttons[1];

        expect(confirmButton.textContent.trim()).toBe('Confirmer');
      });
    });
  });

  describe('avec des labels personnalisés', () => {
    const customData: ConfirmDeleteEntityData = {
      message: 'Voulez-vous vraiment supprimer cette consommation ?',
      cancelLabel: 'Non, annuler',
      confirmLabel: 'Oui, supprimer',
    };

    beforeEach(async () => {
      setupTest(customData);
      await fixture.whenStable();
    });

    it('should display custom message', () => {
      expect(component['message']()).toBe(
        'Voulez-vous vraiment supprimer cette consommation ?',
      );
    });

    it('should return custom cancel label', () => {
      expect(component['cancelLabel']()).toBe('Non, annuler');
    });

    it('should return custom confirm label', () => {
      expect(component['confirmLabel']()).toBe('Oui, supprimer');
    });

    describe('template', () => {
      it('should display custom cancel button label', () => {
        const buttons = fixture.nativeElement.querySelectorAll(
          '[role="group"] actee-button',
        );
        const cancelButton = buttons[0];

        expect(cancelButton.textContent.trim()).toBe('Non, annuler');
      });

      it('should display custom confirm button label', () => {
        const buttons = fixture.nativeElement.querySelectorAll(
          '[role="group"] actee-button',
        );
        const confirmButton = buttons[1];

        expect(confirmButton.textContent.trim()).toBe('Oui, supprimer');
      });
    });
  });

  describe('avec message vide', () => {
    const emptyMessageData: ConfirmDeleteEntityData = {
      message: '',
    };

    beforeEach(async () => {
      setupTest(emptyMessageData);
      await fixture.whenStable();
    });

    it('should return empty string for message', () => {
      expect(component['message']()).toBe('');
    });

    it('should return default cancel label', () => {
      expect(component['cancelLabel']()).toBe('Annuler');
    });

    it('should return default confirm label', () => {
      expect(component['confirmLabel']()).toBe('Confirmer');
    });
  });

  describe("utilisation comme consommateur (scénarios d'intégration)", () => {
    describe('suppression de consommation', () => {
      const consommationData: ConfirmDeleteEntityData = {
        message:
          'Êtes-vous sûr(e) de vouloir supprimer cette consommation ? Cette action est irréversible.',
      };

      beforeEach(async () => {
        setupTest(consommationData);
        await fixture.whenStable();
      });

      it('should display consommation deletion message', () => {
        const messageElement = fixture.nativeElement.querySelector('[role="alert"]');

        expect(messageElement.textContent.trim()).toContain(
          'supprimer cette consommation',
        );
      });

      it('should return true when user confirms deletion', () => {
        component['close'](true);

        expect(modalService.close).toHaveBeenCalledWith({
          type: 'close',
          value: true,
        });
      });

      it('should return false when user cancels deletion', () => {
        component['close'](false);

        expect(modalService.close).toHaveBeenCalledWith({
          type: 'close',
          value: false,
        });
      });
    });

    describe('suppression de livraison', () => {
      const livraisonData: ConfirmDeleteEntityData = {
        message:
          'Êtes-vous sûr(e) de vouloir supprimer cette livraison ? Cette action est irréversible.',
      };

      beforeEach(async () => {
        setupTest(livraisonData);
        await fixture.whenStable();
      });

      it('should display livraison deletion message', () => {
        const messageElement = fixture.nativeElement.querySelector('[role="alert"]');

        expect(messageElement.textContent.trim()).toContain('supprimer cette livraison');
      });
    });
  });
});
