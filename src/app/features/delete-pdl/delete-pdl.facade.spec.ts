import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationService } from '@core/navigation/navigation.service';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { NotificationService } from '@shared/components/notification/notification.service';
import { DeletePdlFacade } from './delete-pdl.facade';
import { DeletePdlStore } from './delete-pdl.store';

describe('DeletePdlFacade', () => {
  let pdlsStoreMock: { setSelectedPdl: Mock; delete: Mock };
  let deletePdlStoreMock: {
    selectedPdlId: ReturnType<typeof signal<string | null>>;
    isDeletePending: ReturnType<typeof signal<boolean>>;
  };
  let navigationMock: { goToPreviousMainPage: Mock; navigate: Mock };
  let notificationMock: { success: Mock };

  const setup = (): DeletePdlFacade => {
    pdlsStoreMock = {
      setSelectedPdl: vi.fn(),
      delete: vi.fn().mockResolvedValue({ status: 'success' }),
    };
    deletePdlStoreMock = {
      selectedPdlId: signal<string | null>('pdl-1'),
      isDeletePending: signal(false),
    };
    navigationMock = { goToPreviousMainPage: vi.fn(), navigate: vi.fn() };
    notificationMock = { success: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        DeletePdlFacade,
        { provide: DeletePdlStore, useValue: deletePdlStoreMock },
        { provide: PdlsStore, useValue: pdlsStoreMock },
        { provide: NavigationService, useValue: navigationMock },
        { provide: NotificationService, useValue: notificationMock },
      ],
    });

    return TestBed.inject(DeletePdlFacade);
  };

  describe('initial state', () => {
    it('should expose the two tunnel steps', () => {
      expect(setup().steps.map((step) => step.label)).toEqual([
        'Motif de suppression',
        'Suppression définitive',
      ]);
    });

    it('should start at step 1 with the "error" reason', () => {
      const facade = setup();
      expect(facade.currentStep()).toBe(1);
      expect(facade.reason()).toBe('error');
      expect(facade.isLastStep()).toBe(false);
      expect(facade.isStepActive()).toBe(true);
    });
  });

  describe('goToNextStep / goToPreviousStep', () => {
    it('should reach the last step then come back', () => {
      const facade = setup();
      facade.goToNextStep();
      expect(facade.currentStep()).toBe(2);
      expect(facade.isLastStep()).toBe(true);
      facade.goToPreviousStep();
      expect(facade.currentStep()).toBe(1);
      expect(facade.reason()).toBe('error');
    });
  });

  describe('goToStep', () => {
    it('should go back to a past step', () => {
      const facade = setup();
      facade.goToNextStep();
      facade.goToStep(1);
      expect(facade.currentStep()).toBe(1);
    });

    it('should ignore the current step and future steps', () => {
      const facade = setup();
      facade.goToStep(1);
      expect(facade.currentStep()).toBe(1);
      facade.goToStep(2);
      expect(facade.currentStep()).toBe(1);
    });

    it('should ignore steps below 1', () => {
      const facade = setup();
      facade.goToNextStep();
      facade.goToStep(0);
      expect(facade.currentStep()).toBe(2);
    });

    it('should ignore any step while the deletion is pending', () => {
      const facade = setup();
      facade.goToNextStep();
      deletePdlStoreMock.isDeletePending.set(true);
      facade.goToStep(1);
      expect(facade.currentStep()).toBe(2);
    });
  });

  describe('setSelectedPdlId', () => {
    it('should select the PDL in the domain store', () => {
      setup().setSelectedPdlId('pdl-2');
      expect(pdlsStoreMock.setSelectedPdl).toHaveBeenCalledWith('pdl-2');
    });
  });

  describe('leaveTunnel', () => {
    it('should go back to the previous main page', () => {
      setup().leaveTunnel();
      expect(navigationMock.goToPreviousMainPage).toHaveBeenCalled();
    });
  });

  describe('deletePdl', () => {
    it('should delete the selected PDL, notify and navigate to the PDL list', async () => {
      await setup().deletePdl();
      expect(pdlsStoreMock.delete).toHaveBeenCalledWith('pdl-1');
      expect(notificationMock.success).toHaveBeenCalledWith({
        description: 'Le PDL a bien été supprimé',
      });
      expect(navigationMock.navigate).toHaveBeenCalledWith(['pdl']);
    });

    it('should neither notify nor navigate when the deletion fails', async () => {
      const facade = setup();
      pdlsStoreMock.delete.mockResolvedValue({ status: 'error' });
      await facade.deletePdl();
      expect(notificationMock.success).not.toHaveBeenCalled();
      expect(navigationMock.navigate).not.toHaveBeenCalled();
    });
  });
});
