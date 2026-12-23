import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { FieldTree } from '@angular/forms/signals';
import { buildSirenFile } from '../declarations-op-enfants.fixture';
import { DECLARATION_FICHIER_MAX_OCTETS } from '../declarations-op-enfants.models';
import { ImportHorsPlateformeFormService } from './import-hors-plateforme-form.service';
import {
  EMPTY_IMPORT_HORS_PLATEFORME_FORM_MODEL,
  ImportHorsPlateformeFormModel,
} from './import-hors-plateforme-form.model';

describe('ImportHorsPlateformeFormService', () => {
  let service: ImportHorsPlateformeFormService;
  let form: FieldTree<ImportHorsPlateformeFormModel>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ImportHorsPlateformeFormService,
      ],
    });
    service = TestBed.inject(ImportHorsPlateformeFormService);
    form = TestBed.runInInjectionContext(() =>
      service.createForm({ action: async () => undefined }),
    );
  });

  function fileErrorKinds(): string[] {
    return form
      .files()
      .errors()
      .map((error) => error.kind);
  }

  describe('files', () => {
    it('should be required', () => {
      expect(fileErrorKinds()).toEqual(['required']);
    });

    it('should accept a .csv or .xlsx file', () => {
      form.files().value.set([buildSirenFile('perimetre.csv')]);
      expect(fileErrorKinds()).toEqual([]);

      form.files().value.set([buildSirenFile('PERIMETRE.XLSX')]);
      expect(fileErrorKinds()).toEqual([]);
    });

    it('should refuse another format', () => {
      form.files().value.set([buildSirenFile('perimetre.txt')]);
      expect(fileErrorKinds()).toEqual(['fileFormat']);
    });

    it('should refuse a file over 1 Mo', () => {
      const file = buildSirenFile(
        'perimetre.csv',
        'x'.repeat(DECLARATION_FICHIER_MAX_OCTETS + 1),
      );
      form.files().value.set([file]);
      expect(fileErrorKinds()).toEqual(['fileSize']);
    });

    it('should be cleared', () => {
      form.files().value.set([buildSirenFile('perimetre.csv')]);

      service.clearFiles();

      expect(service.model().files).toEqual([]);
      expect(fileErrorKinds()).toEqual(['required']);
    });
  });

  describe('expediteur and commentaire', () => {
    it('should be required', () => {
      expect(form.expediteur().errors()[0]?.kind).toBe('required');
      expect(form.commentaire().errors()[0]?.kind).toBe('required');
    });

    it('should refuse a text made of spaces only', () => {
      form.expediteur().value.set('   ');
      expect(
        form
          .expediteur()
          .errors()
          .map((e) => e.kind),
      ).toContain('blank');
    });

    it('should enforce the backend max lengths', () => {
      form.expediteur().value.set('a'.repeat(256));
      form.commentaire().value.set('a'.repeat(2001));
      expect(
        form
          .expediteur()
          .errors()
          .map((e) => e.kind),
      ).toContain('maxLength');
      expect(
        form
          .commentaire()
          .errors()
          .map((e) => e.kind),
      ).toContain('maxLength');
    });
  });

  describe('getPayload', () => {
    it('should return null without file', () => {
      expect(service.getPayload()).toBeNull();
    });

    it('should normalize the SIREN and trim the texts', () => {
      const file = buildSirenFile();
      service.model.set({
        opId: '200 000 172',
        files: [file],
        expediteur: '  Jeanne Dupont ',
        commentaire: ' Reçu le 14/10  ',
      });

      expect(service.getPayload()).toEqual({
        opId: '200000172',
        file,
        expediteur: 'Jeanne Dupont',
        commentaire: 'Reçu le 14/10',
      });
    });
  });

  it('should reset the model', () => {
    service.model.set({
      opId: '200000172',
      files: [buildSirenFile()],
      expediteur: 'Jeanne',
      commentaire: 'Reçu',
    });

    service.reset();

    expect(service.model()).toEqual(EMPTY_IMPORT_HORS_PLATEFORME_FORM_MODEL);
  });
});
