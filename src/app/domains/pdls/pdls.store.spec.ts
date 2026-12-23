import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OpStore } from '@domains/op/op.store';
import type { ArmoireEclairagePayload } from './models/armoire-eclairage.model';
import type { PointDeLivraison } from './models/pdls.model';
import { PdlsStore } from './pdls.store';

const PAYLOAD: ArmoireEclairagePayload = {
  nom: 'Armoire du port',
  adressePrincipale: null,
};

describe('PdlsStore', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    return {
      store: TestBed.inject(PdlsStore),
      http: TestBed.inject(HttpTestingController),
    };
  };

  it('should update the armoire of a PDL that has one', async () => {
    const { store, http } = setup();
    const pdl = { id: 'pdl-1', armoire: { id: 'armoire-1' } } as PointDeLivraison;

    const result = store.saveArmoire(pdl, PAYLOAD);
    const request = http.expectOne(
      (req) => req.method === 'PATCH' && req.url.endsWith('/armoires/armoire-1'),
    );
    expect(request.request.body).toEqual(PAYLOAD);
    request.flush({});

    expect((await result).status).toBe('success');
  });

  it('should create the armoire of a PDL that has none', async () => {
    const { store, http } = setup();
    const pdl = { id: 'pdl-1', armoire: null } as PointDeLivraison;

    const result = store.saveArmoire(pdl, PAYLOAD);
    const request = http.expectOne(
      (req) => req.method === 'POST' && req.url.endsWith('/armoires'),
    );
    expect(request.request.body).toEqual({ ...PAYLOAD, pdlId: 'pdl-1' });
    request.flush({});

    expect((await result).status).toBe('success');
  });

  describe('launchExport', () => {
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    const exportRequest = (http: HttpTestingController) =>
      http.expectOne((req) => req.url.endsWith('/pdls/export'));
    const setupExport = () => {
      TestBed.configureTestingModule({
        providers: [
          { provide: OpStore, useValue: { selectedOpId: signal('219400801') } },
        ],
      });
      return setup();
    };

    it('should send the filters of the view and stop loading on success', async () => {
      const { store, http } = setupExport();
      const createObjectURL = vi.fn(() => 'blob:export');
      vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL: vi.fn() });
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue(undefined);

      const result = store.launchExport({
        typeEnergie: ['electricite', 'eau'],
        typeRattachement: ['armoire_eclairage'],
        search: 'port',
      });
      expect(store.exportLoading()).toBe(true);
      const request = exportRequest(http);
      const { params } = request.request;
      expect(params.getAll('typeEnergie')).toEqual(['electricite', 'eau']);
      expect(params.getAll('typeRattachement')).toEqual(['armoire_eclairage']);
      expect(params.get('search')).toBe('port');
      request.flush(new Blob(), {
        headers: { 'Content-Disposition': 'attachment; filename="IPPER_PDL_Test.xlsx"' },
      });
      await result;

      expect(createObjectURL).toHaveBeenCalledOnce();

      expect(store.exportLoading()).toBe(false);
    });

    it('should name the file with the date when the API gives no name', async () => {
      const { store, http } = setupExport();
      vi.stubGlobal('URL', {
        ...URL,
        createObjectURL: vi.fn(() => 'blob:export'),
        revokeObjectURL: vi.fn(),
      });
      const fileNames: string[] = [];
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        fileNames.push(this.download);
      });

      const result = store.launchExport({
        typeEnergie: [],
        typeRattachement: [],
        search: '',
      });
      exportRequest(http).flush(new Blob());
      await result;

      expect(fileNames).toEqual([
        expect.stringMatching(/^IPPER_PDL_\d{2}-\d{2}-\d{4}\.xlsx$/),
      ]);
    });

    it('should stop loading and reject on error', async () => {
      const { store, http } = setupExport();

      const result = store.launchExport({
        typeEnergie: [],
        typeRattachement: [],
        search: '',
      });
      const request = exportRequest(http);
      expect(request.request.urlWithParams).toMatch(/\/pdls\/export\?opId=219400801$/);
      request.error(new ProgressEvent('error'));

      await expect(result).rejects.toBeTruthy();
      expect(store.exportLoading()).toBe(false);
    });
  });
});
