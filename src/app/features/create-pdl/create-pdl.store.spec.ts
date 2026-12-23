import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { CreatePdlStore } from './create-pdl.store';

describe('CreatePdlStore', () => {
  const createIsPending = signal(false);
  let store: InstanceType<typeof CreatePdlStore>;

  beforeEach(() => {
    createIsPending.set(false);
    TestBed.configureTestingModule({
      providers: [CreatePdlStore, { provide: PdlsStore, useValue: { createIsPending } }],
    });
    store = TestBed.inject(CreatePdlStore);
  });

  describe('rattachement choice', () => {
    it('is hidden at start', () => {
      expect(store.isRattachementChoiceShown()).toBe(false);
    });

    it('is shown then hidden on demand', () => {
      store.showRattachementChoice();
      expect(store.isRattachementChoiceShown()).toBe(true);

      store.hideRattachementChoice();
      expect(store.isRattachementChoiceShown()).toBe(false);
    });

    it('is hidden again when the creation is reset', () => {
      store.showRattachementChoice();

      store.resetPdlCreation();

      expect(store.isRattachementChoiceShown()).toBe(false);
    });
  });

  describe('goToStep', () => {
    beforeEach(() => {
      store.setCurrentStep(3);
    });

    it('goes back to a past step', () => {
      store.goToStep(1);

      expect(store.currentStep()).toBe(1);
    });

    it('shows the energy choice when going back to the first step', () => {
      store.showRattachementChoice();

      store.goToStep(1);

      expect(store.isRattachementChoiceShown()).toBe(false);
    });

    it('ignores the current step', () => {
      store.goToStep(3);

      expect(store.currentStep()).toBe(3);
    });

    it('ignores a future step', () => {
      store.goToStep(4);

      expect(store.currentStep()).toBe(3);
    });

    it('ignores an out of range step', () => {
      store.goToStep(0);

      expect(store.currentStep()).toBe(3);
    });

    it('stays on the current step while the PDL is being created', () => {
      createIsPending.set(true);

      store.goToStep(1);

      expect(store.currentStep()).toBe(3);
    });
  });
});
