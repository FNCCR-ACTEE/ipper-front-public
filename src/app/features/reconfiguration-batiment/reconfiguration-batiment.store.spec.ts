import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import { ReconfigurationBatimentFormService } from './reconfiguration-batiment.form';
import { ReconfigurationBatimentStore } from './reconfiguration-batiment.store';

describe('ReconfigurationBatimentStore', () => {
  const updateIsPending = signal(false);
  let store: InstanceType<typeof ReconfigurationBatimentStore>;

  beforeEach(() => {
    updateIsPending.set(false);
    TestBed.configureTestingModule({
      providers: [
        ReconfigurationBatimentStore,
        { provide: SiteStore, useValue: { selectedSite: signal(null), updateIsPending } },
        { provide: PdlsStore, useValue: {} },
        {
          provide: ReconfigurationBatimentFormService,
          useValue: { batiments: signal([]), initialBatiments: signal([]) },
        },
        { provide: AdressesApiService, useValue: {} },
      ],
    });
    store = TestBed.inject(ReconfigurationBatimentStore);
  });

  describe('goToStep', () => {
    it('should go back to a past step', () => {
      store.goToNextStep();
      store.goToNextStep();

      store.goToStep(1);

      expect(store.step()).toBe(1);
    });

    it('should not move forward when the target step is ahead', () => {
      store.goToNextStep();

      store.goToStep(3);

      expect(store.step()).toBe(2);
    });

    it('should stay on the current step while the site is being saved', () => {
      store.goToNextStep();
      store.goToNextStep();
      updateIsPending.set(true);

      store.goToStep(1);

      expect(store.step()).toBe(3);
    });

    it('should not go below the first step', () => {
      store.goToNextStep();

      store.goToStep(0);

      expect(store.step()).toBe(1);
    });
  });
});
