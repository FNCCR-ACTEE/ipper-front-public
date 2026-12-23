import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { ConsommationEclairagePublicStore } from '@domains/consommation-eclairage-public/consommation-eclairage-public.store';
import { OpStore } from '@domains/op/op.store';
import { PdlsStore } from '@domains/pdls/pdls.store';
import { EclairagePublicStore } from './eclairage-public.store';

describe('EclairagePublicStore', () => {
  const setup = (canReadPdls: boolean) => {
    TestBed.configureTestingModule({
      providers: [
        EclairagePublicStore,
        { provide: OpStore, useValue: { selectedOpId: signal('op-1') } },
        {
          provide: AuthenticationStore,
          useValue: { hasPermissions: () => canReadPdls },
        },
        {
          provide: ConsommationEclairagePublicStore,
          useValue: {
            entities: signal([]),
            entityMap: signal({}),
            isLoading: signal(false),
          },
        },
        {
          provide: PdlsStore,
          useValue: {
            pdlListEntities: signal([
              { typeRattachement: 'armoire_eclairage' },
              { typeRattachement: 'armoire_eclairage' },
              { typeRattachement: 'sites_batiments' },
            ]),
          },
        },
      ],
    });
    return TestBed.inject(EclairagePublicStore);
  };

  it('should count the public lighting meters', () => {
    expect(setup(true).metersCount()).toBe(2);
  });

  it('should count no meter without permission on the PDLs', () => {
    expect(setup(false).metersCount()).toBe(0);
  });
});
