import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { Dispatcher } from '@ngrx/signals/events';
import { OpStore } from '@domains/op/op.store';
import { TypeOP } from '@domains/op/op.models';
import { siteEvents } from '@domains/sites/sites.events';
import { CartoApiService } from './carto.api';

describe('CartoApiService', () => {
  const emptyCollection = { type: 'FeatureCollection', features: [] };

  let selectedOpData: ReturnType<typeof signal<{ id: string; typeOp: TypeOP } | null>>;

  const setup = () => {
    selectedOpData = signal<{ id: string; typeOp: TypeOP } | null>(null);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: OpStore,
          useValue: { selectedOpData, selectedOpId: signal(null) },
        },
      ],
    });

    const service = TestBed.inject(CartoApiService);
    const httpTesting = TestBed.inject(HttpTestingController);
    const dispatcher = TestBed.inject(Dispatcher);

    return { service, httpTesting, dispatcher };
  };

  const selectOp = (httpTesting: HttpTestingController): TestRequest => {
    selectedOpData.set({ id: 'op-1', typeOp: TypeOP.COMMUNE });
    TestBed.tick();
    httpTesting
      .expectOne((req) => req.url.includes('geo.api.gouv.fr'))
      .flush(emptyCollection);
    return expectPointsRequest(httpTesting);
  };

  const expectPointsRequest = (httpTesting: HttpTestingController): TestRequest =>
    httpTesting.expectOne((req) => req.url.includes('carto/sites/points'));

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  describe('sites points', () => {
    it('should request the points with the op id and the invalidation token', () => {
      const { httpTesting } = setup();
      const request = selectOp(httpTesting);

      expect(request.request.params.get('opId')).toBe('op-1');
      expect(request.request.params.get('v')).not.toBeNull();

      request.flush(emptyCollection);
    });

    const invalidatingEvents = {
      created: () => siteEvents.created(),
      updated: () => siteEvents.updated({ siteId: 'site-1' }),
      deleted: () => siteEvents.deleted({ siteIds: ['site-1'] }),
      localised: () => siteEvents.localised(),
    };

    for (const [label, event] of Object.entries(invalidatingEvents)) {
      it(`should reload the points after a site is ${label}`, () => {
        const { httpTesting, dispatcher } = setup();
        const first = selectOp(httpTesting);
        const initialToken = first.request.params.get('v');
        first.flush(emptyCollection);

        vi.spyOn(Date, 'now').mockReturnValue(Number(initialToken) + 1000);
        dispatcher.dispatch(event());
        TestBed.tick();

        const reloaded = expectPointsRequest(httpTesting);

        expect(reloaded.request.params.get('v')).not.toBe(initialToken);

        reloaded.flush(emptyCollection);
      });
    }

    it('should not reload the points when a site is verified', () => {
      const { httpTesting, dispatcher } = setup();
      selectOp(httpTesting).flush(emptyCollection);

      dispatcher.dispatch(siteEvents.verified());
      TestBed.tick();

      httpTesting.expectNone((req) => req.url.includes('carto/sites/points'));
    });
  });

  describe('buildTileUrl', () => {
    it('should carry the op id and the current invalidation token', () => {
      const { service, httpTesting } = setup();
      selectOp(httpTesting).flush(emptyCollection);

      const url = service.buildTileUrl('sites', 'op-1');

      expect(url).toContain('carto/tiles/sites/{z}/{x}/{y}.mvt');
      expect(url).toContain('opId=op-1');
      expect(url).toContain(`v=${service.version()}`);
    });

    it('should change after a site mutation', () => {
      const { service, httpTesting, dispatcher } = setup();
      selectOp(httpTesting).flush(emptyCollection);
      const before = service.buildTileUrl('sites', 'op-1');

      vi.spyOn(Date, 'now').mockReturnValue(service.version() + 1000);
      dispatcher.dispatch(siteEvents.created());
      TestBed.tick();
      expectPointsRequest(httpTesting).flush(emptyCollection);

      expect(service.buildTileUrl('sites', 'op-1')).not.toBe(before);
    });
  });

  describe('contour', () => {
    it('should not carry the invalidation token', () => {
      const { httpTesting } = setup();
      selectedOpData.set({ id: 'op-1', typeOp: TypeOP.COMMUNE });
      TestBed.tick();

      const request = httpTesting.expectOne((req) => req.url.includes('geo.api.gouv.fr'));

      expect(request.request.params.get('v')).toBeNull();

      request.flush(emptyCollection);
      expectPointsRequest(httpTesting).flush(emptyCollection);
    });
  });

  describe('API in error', () => {
    it('should expose no contour and no point instead of throwing', async () => {
      const { service, httpTesting } = setup();
      selectedOpData.set({ id: 'op-1', typeOp: TypeOP.COMMUNE });
      TestBed.tick();

      httpTesting
        .expectOne((req) => req.url.includes('geo.api.gouv.fr'))
        .flush(null, { status: 404, statusText: 'Not Found' });
      expectPointsRequest(httpTesting).flush(null, {
        status: 500,
        statusText: 'Server Error',
      });
      await TestBed.inject(ApplicationRef).whenStable();

      expect(service.contour()).toBeNull();
      expect(service.sitesPoints()).toEqual(emptyCollection);
    });
  });
});
