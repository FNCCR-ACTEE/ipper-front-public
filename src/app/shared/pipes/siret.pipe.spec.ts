import { SiretPipe } from './siret.pipe';

describe('SiretPipe', () => {
  const pipe = new SiretPipe();

  it('should group the SIREN by 3 and keep the NIC as a single block', () => {
    expect(pipe.transform('47976684200724')).toBe('479 766 842 00724');
  });

  it('should normalize an already spaced SIRET', () => {
    expect(pipe.transform('479 766 842 00724')).toBe('479 766 842 00724');
  });

  it('should format a bare SIREN without trailing space', () => {
    expect(pipe.transform('479766842')).toBe('479 766 842');
  });

  it('should return a dash when the value is missing', () => {
    expect(pipe.transform(null)).toBe('-');
    expect(pipe.transform('')).toBe('-');
  });
});
