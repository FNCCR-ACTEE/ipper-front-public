import { AdresseBan } from '@domains/sites/site-creation.models';
import { AdressePipe } from './adresse.pipe';

describe('AdressePipe', () => {
  let pipe: AdressePipe;

  beforeEach(() => {
    pipe = new AdressePipe();
  });

  it('should create', () => {
    expect(pipe).toBeTruthy();
  });

  describe('format full (default)', () => {
    it('should return "-" when value is null', () => {
      expect(pipe.transform(null)).toBe('-');
    });

    it('should format a complete address with rep (avec espace avant le suffixe)', () => {
      const adresse: AdresseBan = {
        cleInteropBan: '75056_7560_00012',
        numero: 12,
        rep: 'bis',
        nomVoie: 'Rue de la Paix',
        codePostal: '75002',
        codeInsee: '75056',
        nomCommune: 'Paris',
        position: { type: 'Point', coordinates: [2.3308, 48.8698] },
      };

      expect(pipe.transform(adresse)).toBe('12 bis, Rue de la Paix 75002 Paris');
    });

    it('should format an address without rep (null)', () => {
      const adresse: AdresseBan = {
        cleInteropBan: '75056_7560_00005',
        numero: 5,
        rep: null,
        nomVoie: 'Avenue des Champs-Élysées',
        codePostal: '75008',
        codeInsee: '75056',
        nomCommune: 'Paris',
        position: { type: 'Point', coordinates: [2.3065, 48.8698] },
      };

      expect(pipe.transform(adresse)).toBe('5, Avenue des Champs-Élysées 75008 Paris');
    });

    it('should format an address with rep as "ter"', () => {
      const adresse: AdresseBan = {
        cleInteropBan: '69123_1234_00003',
        numero: 3,
        rep: 'ter',
        nomVoie: 'Boulevard Victor Hugo',
        codePostal: '69002',
        codeInsee: '69123',
        nomCommune: 'Lyon',
        position: { type: 'Point', coordinates: [4.8357, 45.764] },
      };

      expect(pipe.transform(adresse)).toBe('3 ter, Boulevard Victor Hugo 69002 Lyon');
    });
  });

  describe('format rue', () => {
    it('should return "-" when value is null', () => {
      expect(pipe.transform(null, 'rue')).toBe('-');
    });

    it('should format only street with rep (avec espace avant le suffixe)', () => {
      const adresse: AdresseBan = {
        cleInteropBan: '75056_7560_00012',
        numero: 12,
        rep: 'bis',
        nomVoie: 'Rue de la Paix',
        codePostal: '75002',
        codeInsee: '75056',
        nomCommune: 'Paris',
        position: { type: 'Point', coordinates: [2.3308, 48.8698] },
      };

      expect(pipe.transform(adresse, 'rue')).toBe('12 bis, Rue de la Paix');
    });

    it('should format only street without rep', () => {
      const adresse: AdresseBan = {
        cleInteropBan: '75056_7560_00005',
        numero: 5,
        rep: null,
        nomVoie: 'Avenue des Champs-Élysées',
        codePostal: '75008',
        codeInsee: '75056',
        nomCommune: 'Paris',
        position: { type: 'Point', coordinates: [2.3065, 48.8698] },
      };

      expect(pipe.transform(adresse, 'rue')).toBe('5, Avenue des Champs-Élysées');
    });
  });
});
