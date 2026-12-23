import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AdressesApiService } from '@domains/adresses/adresses.api';
import { ParcelleRnbsStore } from '@domains/adresses/parcelle-rnbs.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SiteStore } from '@domains/sites/sites.store';
import { ReconfigurationParcellesFormService } from './reconfiguration-parcelles.form';
import { ReconfigurationParcellesStore } from './reconfiguration-parcelles.store';

describe('ReconfigurationParcellesStore', () => {
  const updateIsPending = signal(false);
  let store: InstanceType<typeof ReconfigurationParcellesStore>;

  beforeEach(() => {
    updateIsPending.set(false);
    TestBed.configureTestingModule({
      providers: [
        ReconfigurationParcellesStore,
        { provide: SiteStore, useValue: { selectedSite: signal(null), updateIsPending } },
        { provide: PdlsStore, useValue: { pdlListEntities: signal([]) } },
        {
          provide: ReconfigurationParcellesFormService,
          useValue: { parcelles: signal([]), initialParcelles: signal([]) },
        },
        {
          provide: ParcelleRnbsStore,
          useValue: { rnbsByParcelle: signal({}), isLoading: signal(false) },
        },
        { provide: AdressesApiService, useValue: {} },
      ],
    });
    store = TestBed.inject(ReconfigurationParcellesStore);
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
