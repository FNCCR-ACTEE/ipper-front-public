import type { SelectOption } from '@shared/components/forms/select-input/select-input.component';
import {
  getFieldOptionsForType,
  OPTION_TARIFAIRE_OPTIONS,
  PROFIL_CONSOMMATION_OPTIONS,
  TARIF_OPTIONS,
  UNITE_OPTIONS_BOIS,
  UNITE_OPTIONS_BOIS_BUCHES,
  UNITE_OPTIONS_DEFAULT,
  UNITE_OPTIONS_FIOUL,
  UNITE_OPTIONS_GAZ_HORS_RESEAU,
  UNITE_OPTIONS_GAZ_RESEAU,
} from './pdl-form.utils';

describe('pdl-form.utils', () => {
  describe('getFieldOptionsForType', () => {
    describe('unite', () => {
      const CASES: [string, SelectOption[]][] = [
        ['gaz_naturel', UNITE_OPTIONS_GAZ_RESEAU],
        ['gaz_naturel_liquefie', UNITE_OPTIONS_GAZ_HORS_RESEAU],
        ['propane', UNITE_OPTIONS_GAZ_HORS_RESEAU],
        ['butane', UNITE_OPTIONS_GAZ_HORS_RESEAU],
        ['plaquettes_industrie', UNITE_OPTIONS_BOIS],
        ['plaquettes_forestieres', UNITE_OPTIONS_BOIS],
        ['pellets', UNITE_OPTIONS_BOIS],
        ['bois_buches', UNITE_OPTIONS_BOIS_BUCHES],
        ['fioul_domestique', UNITE_OPTIONS_FIOUL],
      ];

      CASES.forEach(([type, expected]) => {
        it(`should return correct options for ${type}`, () => {
          expect(getFieldOptionsForType('unite', type)).toEqual(expected);
        });
      });

      it('should return default options for network types (electricite)', () => {
        expect(getFieldOptionsForType('unite', 'electricite')).toEqual(
          UNITE_OPTIONS_DEFAULT,
        );
      });

      it('should return default options for unknown type', () => {
        expect(getFieldOptionsForType('unite', 'unknown')).toEqual(UNITE_OPTIONS_DEFAULT);
      });

      it('should return default options for empty type string', () => {
        expect(getFieldOptionsForType('unite', '')).toEqual(UNITE_OPTIONS_DEFAULT);
      });
    });

    describe('segmentTarifaire', () => {
      it('should return TARIF_OPTIONS regardless of type', () => {
        expect(getFieldOptionsForType('segmentTarifaire', 'electricite')).toEqual(
          TARIF_OPTIONS,
        );
      });

      it('should return TARIF_OPTIONS for gaz_naturel', () => {
        expect(getFieldOptionsForType('segmentTarifaire', 'gaz_naturel')).toEqual(
          TARIF_OPTIONS,
        );
      });

      it('should return TARIF_OPTIONS for empty type string', () => {
        expect(getFieldOptionsForType('segmentTarifaire', '')).toEqual(TARIF_OPTIONS);
      });
    });

    describe('profilConsommation', () => {
      it('should return PROFIL_CONSOMMATION_OPTIONS for gaz_naturel', () => {
        expect(getFieldOptionsForType('profilConsommation', 'gaz_naturel')).toEqual(
          PROFIL_CONSOMMATION_OPTIONS,
        );
      });

      it('should return empty array for electricite', () => {
        expect(getFieldOptionsForType('profilConsommation', 'electricite')).toEqual([]);
      });

      it('should return empty array for pellets', () => {
        expect(getFieldOptionsForType('profilConsommation', 'pellets')).toEqual([]);
      });

      it('should return empty array for empty type string', () => {
        expect(getFieldOptionsForType('profilConsommation', '')).toEqual([]);
      });
    });

    describe('optionTarifaire', () => {
      it('should return OPTION_TARIFAIRE_OPTIONS for gaz_naturel', () => {
        expect(getFieldOptionsForType('optionTarifaire', 'gaz_naturel')).toEqual(
          OPTION_TARIFAIRE_OPTIONS,
        );
      });

      it('should return empty array for electricite', () => {
        expect(getFieldOptionsForType('optionTarifaire', 'electricite')).toEqual([]);
      });

      it('should return empty array for pellets', () => {
        expect(getFieldOptionsForType('optionTarifaire', 'pellets')).toEqual([]);
      });

      it('should return empty array for empty type string', () => {
        expect(getFieldOptionsForType('optionTarifaire', '')).toEqual([]);
      });
    });
  });

  describe('option constants', () => {
    it('TARIF_OPTIONS should contain the 5 expected segment values', () => {
      expect(TARIF_OPTIONS.map((o) => o.value)).toEqual(['C1', 'C2', 'C3', 'C4', 'C5']);
    });

    it('PROFIL_CONSOMMATION_OPTIONS should contain 9 profiles', () => {
      expect(PROFIL_CONSOMMATION_OPTIONS.length).toBe(9);
      expect(PROFIL_CONSOMMATION_OPTIONS[0].value).toBe('P011');
      expect(PROFIL_CONSOMMATION_OPTIONS[8].value).toBe('P019');
    });

    it('OPTION_TARIFAIRE_OPTIONS should contain the 5 expected values', () => {
      expect(OPTION_TARIFAIRE_OPTIONS.map((o) => o.value)).toEqual([
        'T1',
        'T2',
        'T3',
        'T4',
        'TP',
      ]);
    });

    it('UNITE_OPTIONS_GAZ_RESEAU should propose kWh then m3', () => {
      expect(UNITE_OPTIONS_GAZ_RESEAU.map((o) => o.value)).toEqual(['kwh', 'm3']);
    });

    it('UNITE_OPTIONS_DEFAULT should contain kWh and m3', () => {
      const values = UNITE_OPTIONS_DEFAULT.map((o) => o.value);
      expect(values).toContain('kwh');
      expect(values).toContain('m3');
    });

    it('UNITE_OPTIONS_GAZ_HORS_RESEAU should contain m3, kg and kWh', () => {
      const values = UNITE_OPTIONS_GAZ_HORS_RESEAU.map((o) => o.value);
      expect(values).toContain('m3');
      expect(values).toContain('kg');
      expect(values).toContain('kwh');
    });

    it('UNITE_OPTIONS_BOIS should contain kg and kWh', () => {
      const values = UNITE_OPTIONS_BOIS.map((o) => o.value);
      expect(values).toEqual(['kg', 'kwh']);
    });

    it('UNITE_OPTIONS_BOIS_BUCHES should contain stere and kWh', () => {
      const values = UNITE_OPTIONS_BOIS_BUCHES.map((o) => o.value);
      expect(values).toEqual(['stere', 'kwh']);
    });

    it('UNITE_OPTIONS_FIOUL should contain L and kWh', () => {
      const values = UNITE_OPTIONS_FIOUL.map((o) => o.value);
      expect(values).toEqual(['litre', 'kwh']);
    });
  });
});
