import type { Mock } from 'vitest';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationService } from '@core/navigation/navigation.service';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { ProposerAdministrateurFacade } from '@features/proposer-administrateur/proposer-administrateur.facade';
import { BandeauConsentementFacade } from './bandeau-consentement.facade';
import { BandeauConsentementStore } from './bandeau-consentement.store';

describe('BandeauConsentementFacade — proposer un administrateur', () => {
  let facade: BandeauConsentementFacade;
  let open: Mock;

  beforeEach(() => {
    open = vi.fn().mockName('ProposerAdministrateurFacade.open');

    TestBed.configureTestingModule({
      providers: [
        BandeauConsentementFacade,
        {
          provide: BandeauConsentementStore,
          useValue: {
            variante: signal(null),
            isLoading: signal(false),
            bandeau: signal(undefined),
          },
        },
        { provide: NavigationService, useValue: { navigate: vi.fn() } },
        { provide: AuthenticationStore, useValue: { user: signal(null) } },
        { provide: OpStore, useValue: { selectedOpData: signal(null) } },
        { provide: ProposerAdministrateurFacade, useValue: { open } },
      ],
    });
    facade = TestBed.inject(BandeauConsentementFacade);
  });

  it('should open the common modal', () => {
    facade.proposerAdministrateur();

    expect(open).toHaveBeenCalledTimes(1);
  });
});
