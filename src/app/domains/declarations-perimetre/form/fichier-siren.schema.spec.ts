import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { DECLARATION_FICHIER_MAX_OCTETS } from '../declarations-perimetre.models';
import { fichierSirenValidation } from './fichier-siren.schema';

function buildFile(name: string, size = 10): File {
  const file = new File(['x'], name);
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

function buildForm(files: File[]) {
  const model = signal({ files });
  return TestBed.runInInjectionContext(() =>
    form(model, (p) => fichierSirenValidation(p.files)),
  );
}

describe('fichierSirenValidation', () => {
  it('should reject an empty selection', () => {
    const errors = buildForm([]).files().errors();

    expect(errors[0].kind).toBe('required');
  });

  it('should accept a .csv and a .xlsx file', () => {
    expect(
      buildForm([buildFile('liste.csv')])
        .files()
        .errors(),
    ).toEqual([]);
    expect(
      buildForm([buildFile('liste.xlsx')])
        .files()
        .errors(),
    ).toEqual([]);
  });

  it('should accept an extension whatever its case', () => {
    expect(
      buildForm([buildFile('LISTE.CSV')])
        .files()
        .errors(),
    ).toEqual([]);
  });

  it('should reject a .pdf file with a format message', () => {
    const errors = buildForm([buildFile('liste.pdf')])
      .files()
      .errors();

    expect(errors[0].kind).toBe('fileFormat');
    expect(errors[0].message).toContain('.csv, .xlsx');
  });

  it('should reject a file above 1 Mo with a size message', () => {
    const errors = buildForm([buildFile('liste.csv', DECLARATION_FICHIER_MAX_OCTETS + 1)])
      .files()
      .errors();

    expect(errors[0].kind).toBe('fileSize');
    expect(errors[0].message).toContain('1 Mo');
  });

  it('should accept a file exactly at the limit', () => {
    const errors = buildForm([buildFile('liste.csv', DECLARATION_FICHIER_MAX_OCTETS)])
      .files()
      .errors();

    expect(errors).toEqual([]);
  });

  it('should report the format before the size when both are wrong', () => {
    const errors = buildForm([buildFile('liste.pdf', DECLARATION_FICHIER_MAX_OCTETS + 1)])
      .files()
      .errors();

    expect(errors[0].kind).toBe('fileFormat');
  });
});
