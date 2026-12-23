import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { CreatePdlStore } from '@features/create-pdl/create-pdl.store';
import { CreatePdlRepartitionFacade } from './create-pdl-repartition.facade';

describe('CreatePdlRepartitionFacade', () => {
  let facade: CreatePdlRepartitionFacade;
  let mockFormService: {
    switchRepartitionType: Mock;
    prefillSingleSiteDistribution: Mock;
  };
  let mockCreatePdlStore: { setCurrentStep: Mock };

  beforeEach(() => {
    mockFormService = {
      switchRepartitionType: vi
        .fn()
        .mockName('PdlSignalFormService.switchRepartitionType'),
      prefillSingleSiteDistribution: vi
        .fn()
        .mockName('PdlSignalFormService.prefillSingleSiteDistribution'),
    };
    mockCreatePdlStore = {
      setCurrentStep: vi.fn().mockName('CreatePdlStore.setCurrentStep'),
    };

    TestBed.configureTestingModule({
      providers: [
        CreatePdlRepartitionFacade,
        { provide: PdlSignalFormService, useValue: mockFormService },
        { provide: CreatePdlStore, useValue: mockCreatePdlStore },
      ],
    });
    facade = TestBed.inject(CreatePdlRepartitionFacade);
  });

  describe('switchRepartitionType', () => {
    it('should prefill the single site distribution when switching to site', () => {
      facade.switchRepartitionType('site');
      expect(mockFormService.switchRepartitionType).toHaveBeenCalledWith('site');
      expect(mockFormService.prefillSingleSiteDistribution).toHaveBeenCalledOnce();
      expect(
        mockFormService.switchRepartitionType.mock.invocationCallOrder[0],
      ).toBeLessThan(
        mockFormService.prefillSingleSiteDistribution.mock.invocationCallOrder[0],
      );
    });

    it('should not prefill when switching to batiment', () => {
      facade.switchRepartitionType('batiment');
      expect(mockFormService.switchRepartitionType).toHaveBeenCalledWith('batiment');
      expect(mockFormService.prefillSingleSiteDistribution).not.toHaveBeenCalled();
    });
  });
});
