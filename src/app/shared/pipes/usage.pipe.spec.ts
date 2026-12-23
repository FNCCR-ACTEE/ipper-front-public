import { TestBed } from '@angular/core/testing';
import { Usages } from '@shared/tools/usages.utils';
import { UsagePipe } from './usage.pipe';

describe('UsagePipe', () => {
  let pipe: UsagePipe;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [UsagePipe],
    });
    pipe = TestBed.inject(UsagePipe);
  });

  it('should create', () => {
    expect(pipe).toBeTruthy();
  });

  describe('transform', () => {
    it('should transform MAIRIE to its label', () => {
      expect(pipe.transform('mairie')).toBe(Usages.mairie);
    });

    it('should transform ADMINISTRATIF to its label', () => {
      expect(pipe.transform('administratif')).toBe(Usages.administratif);
    });

    it('should transform ECOLE to its label', () => {
      expect(pipe.transform('ecole')).toBe(Usages.ecole);
    });

    it('should transform COLLEGE to its label', () => {
      expect(pipe.transform('college')).toBe(Usages.college);
    });

    it('should transform LYCEE to its label', () => {
      expect(pipe.transform('lycee')).toBe(Usages.lycee);
    });

    it('should transform EQUIPEMENT_SPORTIF to its label', () => {
      expect(pipe.transform('equipement_sportif')).toBe(Usages.equipement_sportif);
    });

    it('should transform EQUIPEMENT_CULTUREL to its label', () => {
      expect(pipe.transform('equipement_culturel')).toBe(Usages.equipement_culturel);
    });

    it('should transform PISCINE to its label', () => {
      expect(pipe.transform('piscine')).toBe(Usages.piscine);
    });

    it('should transform MEDICO_SOCIAL to its label', () => {
      expect(pipe.transform('medico_social')).toBe(Usages.medico_social);
    });

    it('should transform ETABLISSEMENTS_SANITAIRES to its label', () => {
      expect(pipe.transform('etablissements_sanitaires')).toBe(
        Usages.etablissements_sanitaires,
      );
    });

    it('should transform RESTAURATION_COLLECTIVE to its label', () => {
      expect(pipe.transform('restauration_collective')).toBe(
        Usages.restauration_collective,
      );
    });

    it('should handle all valid usage keys', () => {
      const usageKeys = Object.keys(Usages);

      usageKeys.forEach((key) => {
        const result = pipe.transform(key);
        expect(result).toBe(Usages[key as keyof typeof Usages]);
      });
    });
  });
});
