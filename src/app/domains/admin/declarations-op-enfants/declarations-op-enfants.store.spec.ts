import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION } from '@core/interceptors/http-error-context.tokens';
import { ApiBaseService } from '@core/services/api-base.service';
import {
  buildImportPayload,
  IMPORT_RESPONSE_FIXTURE,
} from './declarations-op-enfants.fixture';
import { AdminDeclarationsOpEnfantsStore } from './declarations-op-enfants.store';

const importUrl = ApiBaseService.buildApiUrl(
  'admin/declarations-op-enfants/import-hors-plateforme',
);

describe('AdminDeclarationsOpEnfantsStore', () => {
  let store: InstanceType<typeof AdminDeclarationsOpEnfantsStore>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AdminDeclarationsOpEnfantsStore,
      ],
    });
    store = TestBed.inject(AdminDeclarationsOpEnfantsStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should post the file and the form fields as multipart form data', async () => {
    const payload = buildImportPayload();
    const pending = store.importHorsPlateforme(payload);

    const request = http.expectOne(importUrl);
    expect(request.request.method).toBe('POST');
    const body = request.request.body as FormData;
    expect(body).toBeInstanceOf(FormData);
    expect((body.get('file') as File).name).toBe('perimetre.csv');
    expect(body.get('opId')).toBe('200000172');
    expect(body.get('expediteur')).toBe('Jeanne Dupont');
    expect(body.get('commentaire')).toBe('Reçu sur support@ipper.fr le 14/10');
    expect(request.request.context.get(SKIP_UNPROCESSABLE_ENTITY_NOTIFICATION)).toBe(
      true,
    );
    request.flush(IMPORT_RESPONSE_FIXTURE, { status: 201, statusText: 'Created' });

    expect((await pending).status).toBe('success');
    expect(store.lastImport()).toEqual(IMPORT_RESPONSE_FIXTURE);
  });

  it('should keep no result when the import fails', async () => {
    const pending = store.importHorsPlateforme(buildImportPayload());

    http
      .expectOne(importUrl)
      .flush(
        { message: 'Aucune collectivité connue', name: 'Error', status_code: 422 },
        { status: 422, statusText: 'Unprocessable Content' },
      );

    expect((await pending).status).toBe('error');
    expect(store.lastImport()).toBeNull();
  });

  it('should clear the last import', async () => {
    const pending = store.importHorsPlateforme(buildImportPayload());
    http.expectOne(importUrl).flush(IMPORT_RESPONSE_FIXTURE);
    await pending;

    store.clearLastImport();

    expect(store.lastImport()).toBeNull();
  });
});
