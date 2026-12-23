import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Events } from '@ngrx/signals/events';
import type { Mock } from 'vitest';

import { ApiBaseService } from '@core/services/api-base.service';
import { TypeOP } from '@domains/op/op.models';
import { demandeAjoutEvents } from './demandes-ajout.events';
import { AdminDemandesAjoutStore } from './demandes-ajout.store';

describe('AdminDemandesAjoutStore', () => {
  let store: InstanceType<typeof AdminDemandesAjoutStore>;
  let http: HttpTestingController;
  let onAccepted: Mock;
  let onRefused: Mock;
  let onFailed: Mock;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    store = TestBed.inject(AdminDemandesAjoutStore);
    http = TestBed.inject(HttpTestingController);

    onAccepted = vi.fn().mockName('onAccepted');
    onRefused = vi.fn().mockName('onRefused');
    onFailed = vi.fn().mockName('onFailed');
    const events = TestBed.inject(Events);
    events.on(demandeAjoutEvents.accepted).subscribe(onAccepted);
    events.on(demandeAjoutEvents.refused).subscribe(onRefused);
    events.on(demandeAjoutEvents.failed).subscribe(onFailed);
  });

  afterEach(() => {
    http.verify();
  });

  it('should accept a request then dispatch the accepted event', async () => {
    const pending = store.accept({ demandeId: 'op-1', typeOp: TypeOP.AUTRE });

    const request = http.expectOne(
      ApiBaseService.buildApiUrl('demandes-creation-op/op-1/accept'),
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ typeOp: TypeOP.AUTRE });
    request.flush(null);

    expect((await pending).status).toBe('success');
    expect(onAccepted).toHaveBeenCalledTimes(1);
    expect(onRefused).not.toHaveBeenCalled();
    expect(onFailed).not.toHaveBeenCalled();
  });

  it('should refuse a request then dispatch the refused event', async () => {
    const pending = store.refuse('op-2');

    const request = http.expectOne(
      ApiBaseService.buildApiUrl('demandes-creation-op/op-2/refuse'),
    );
    expect(request.request.body).toEqual({ refusalReason: 'refusal' });
    request.flush(null);

    expect((await pending).status).toBe('success');
    expect(onRefused).toHaveBeenCalledTimes(1);
  });

  it('should dispatch the failed event when the request fails', async () => {
    const pending = store.accept({ demandeId: 'op-1', typeOp: TypeOP.AUTRE });

    http
      .expectOne(ApiBaseService.buildApiUrl('demandes-creation-op/op-1/accept'))
      .flush('failure', { status: 500, statusText: 'Server Error' });

    expect((await pending).status).toBe('error');
    expect(onAccepted).not.toHaveBeenCalled();
    expect(onFailed).toHaveBeenCalledTimes(1);
  });
});
