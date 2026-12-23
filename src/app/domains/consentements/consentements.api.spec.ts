import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ApiBaseService } from '@core/services/api-base.service';
import { ConsentementsApi } from './consentements.api';
import {
  BandeauConsentement,
  ConsentementCollecteCreate,
  DISTRIBUTOR,
} from './consentements.models';

describe('ConsentementsApi', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    return {
      service: TestBed.inject(ConsentementsApi),
      httpTesting: TestBed.inject(HttpTestingController),
    };
  };

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  const payload: ConsentementCollecteCreate = {
    opId: 'op-1',
    dataCollectionAccepted: true,
    privacyNoticeAcknowledged: true,
  };

  it('should return the HttpMutationRequest for the collecte endpoint with the correct params and body', () => {
    const { service } = setup();

    const request = service.collecte({
      distributor: DISTRIBUTOR.ENEDIS,
      consentement: payload,
    });

    expect(request.url).toBe(ApiBaseService.buildApiUrl('consentements/collecte'));
    expect(request.method).toBe('POST');
    expect(request.body).toEqual(payload);
    expect(request.params).toEqual({ provider: DISTRIBUTOR.ENEDIS });
  });

  it('should request the electricity consent banner for the organisation', async () => {
    const { service, httpTesting } = setup();
    const bandeau: BandeauConsentement = {
      adminEmails: ['maire@commune.fr'],
      consentementEnedisActif: false,
      hasAdmin: true,
      isAdmin: false,
      variante: 'relancer_admin',
    };

    const pending = service.getBandeau('op-1');
    const request = httpTesting.expectOne(
      (req) => req.url === ApiBaseService.buildApiUrl('consentements/bandeau'),
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('opId')).toBe('op-1');
    request.flush(bandeau);

    await expect(pending).resolves.toEqual(bandeau);
  });
});
