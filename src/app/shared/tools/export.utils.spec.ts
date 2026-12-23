import { buildExportFileName, downloadTextFile, toCsv, toTsv } from './export.utils';

describe('export utils', () => {
  it('should build a CSV readable by Excel with a BOM, ";" and CRLF', () => {
    expect(
      toCsv([
        ['SIREN', 'Nom'],
        ['214900015', 'Commune de Saumur'],
      ]),
    ).toBe('﻿SIREN;Nom\r\n214900015;Commune de Saumur\r\n');
  });

  it('should quote the cells containing the separator, quotes or line breaks', () => {
    expect(toCsv([['a;b', 'say "hi"', 'line\nbreak', 'plain']])).toBe(
      '﻿"a;b";"say ""hi""";"line\nbreak";plain\r\n',
    );
  });

  it('should build a tab separated text to paste in a spreadsheet', () => {
    expect(
      toTsv([
        ['SIREN', 'Nom'],
        ['214900015', 'Commune de Saumur'],
      ]),
    ).toBe('SIREN\tNom\n214900015\tCommune de Saumur');
  });

  it('should name the export with the day of the export', () => {
    expect(buildExportFileName('perimetre_200000172', 'csv', new Date(2026, 10, 3))).toBe(
      'perimetre_200000172_03-11-2026.csv',
    );
  });

  it('should download the content through a temporary link', () => {
    const click = vi.fn().mockName('HTMLAnchorElement.click');
    const createObjectURL = vi.fn().mockReturnValue('blob:perimetre');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { ...window.URL, createObjectURL, revokeObjectURL });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(click);

    downloadTextFile('SIREN;Nom', 'perimetre.csv', 'text/csv;charset=utf-8');

    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:perimetre');
    expect(document.querySelector('a[download="perimetre.csv"]')).toBeNull();

    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  });
});
