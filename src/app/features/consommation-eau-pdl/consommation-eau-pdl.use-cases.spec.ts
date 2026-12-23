import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { SaisieConsommationEauFacade } from '@features/saisie-consommation-eau/saisie-consommation-eau.facade';
import { ConsommationEauPdlUseCases } from './consommation-eau-pdl.use-cases';

describe('ConsommationEauPdlUseCases', () => {
  const setup = (selectedPdlId: string | null) => {
    const open = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        ConsommationEauPdlUseCases,
        { provide: PdlsStore, useValue: { selectedPdlId: signal(selectedPdlId) } },
        { provide: SaisieConsommationEauFacade, useValue: { open } },
      ],
    });
    return { open, useCases: TestBed.inject(ConsommationEauPdlUseCases) };
  };

  it('should open the entry of the selected meter', async () => {
    const { open, useCases } = setup('pdl-eau');

    await useCases.openCreate();

    expect(open).toHaveBeenCalledWith('pdl-eau');
  });

  it('should open nothing without a selected meter', async () => {
    const { open, useCases } = setup(null);

    await useCases.openCreate();

    expect(open).not.toHaveBeenCalled();
  });
});
