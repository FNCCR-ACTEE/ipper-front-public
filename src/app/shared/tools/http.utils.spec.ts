import { parseContentDispositionFilename } from './http.utils';

describe('parseContentDispositionFilename', () => {
  it('should decode a name encoded via filename*=UTF-8 (accents)', () => {
    const header = "attachment; filename*=UTF-8''export_sites_Mont%C3%A9limar.xlsx";
    expect(parseContentDispositionFilename(header)).toBe('export_sites_Montélimar.xlsx');
  });

  it('should read a simple quoted filename', () => {
    const header = 'attachment; filename="export.xlsx"';
    expect(parseContentDispositionFilename(header)).toBe('export.xlsx');
  });

  it('should read an unquoted filename', () => {
    const header = 'attachment; filename=export.xlsx';
    expect(parseContentDispositionFilename(header)).toBe('export.xlsx');
  });

  it('should return null for a null header', () => {
    expect(parseContentDispositionFilename(null)).toBeNull();
  });

  it('should return null for a header without filename', () => {
    expect(parseContentDispositionFilename('attachment')).toBeNull();
  });

  it('should prefer filename* over filename when both are present', () => {
    const header = 'attachment; filename="repli.xlsx"; filename*=UTF-8\'\'vrai.xlsx';
    expect(parseContentDispositionFilename(header)).toBe('vrai.xlsx');
  });
});
