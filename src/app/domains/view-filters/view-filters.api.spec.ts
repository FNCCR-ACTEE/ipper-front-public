import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ApiBaseService } from '@core/services/api-base.service';
import { OpStore } from '@domains/op/op.store';
import { ViewFiltersApiService } from './view-filters.api';
import { ViewFilters } from './view-filters.model';

const view = (id: string, display: Partial<ViewFilters> = {}): ViewFilters => ({
  id,
  name: `Vue ${id}`,
  icon: 'tag',
  opId: 'op-1',
  filters: { filters: [], sort: [] },
  ...display,
});

describe('ViewFiltersApiService', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OpStore, useValue: { selectedOpId: signal(null) } },
      ],
    });
    return {
      api: TestBed.inject(ViewFiltersApiService),
      httpTesting: TestBed.inject(HttpTestingController),
    };
  };

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should return the received views as is, without inventing a position', async () => {
    const { api, httpTesting } = setup();

    const result = api.getViewFilters('op-1');
    httpTesting
      .expectOne(`${ApiBaseService.buildApiUrl('user-view-filters')}?opId=op-1`)
      .flush([view('a', { position: 1 }), view('b', { position: 0 }), view('c')]);

    expect((await result).map(({ id, position }) => `${id}:${position}`)).toEqual([
      'a:1',
      'b:0',
      'c:undefined',
    ]);
  });

  it('should not pass the visibility nor the position on to a new view', () => {
    const { api } = setup();

    expect(
      api.createViewFilters(view('a', { position: 2, isHidden: true })).body,
    ).toEqual({ ...view('a'), id: undefined, isHidden: undefined, position: undefined });
  });

  it('should PATCH every given view', async () => {
    const { api, httpTesting } = setup();
    const views = [view('a', { position: 0 }), view('b', { position: 1 })];

    const result = api.updateViewFiltersList(views);
    for (const v of views) {
      const req = httpTesting.expectOne(
        ApiBaseService.buildApiUrl(`user-view-filters/${v.id}`),
      );
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(v);
      req.flush(v);
    }

    expect(await result).toEqual(views);
  });
});
