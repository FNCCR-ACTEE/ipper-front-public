import {
  UsagesUtils,
  Usages,
  Usage,
  UsageOption,
  USAGE_ICONS,
  USAGE_COLORS,
} from './usages.utils';

describe('UsagesUtils', () => {
  describe('getUsageKey', () => {
    it('should return the correct key for a valid usage', () => {
      const result = UsagesUtils.getUsageKey(Usages.mairie);
      expect(result).toBe('mairie');
    });

    it('should return the correct key for another valid usage', () => {
      const result = UsagesUtils.getUsageKey(Usages.college);
      expect(result).toBe('college');
    });

    it('should return the correct key for ADMINISTRATIF', () => {
      const result = UsagesUtils.getUsageKey(Usages.administratif);
      expect(result).toBe('administratif');
    });

    it('should handle all valid usages from the enum', () => {
      Object.values(Usages).forEach((usage) => {
        const key = UsagesUtils.getUsageKey(usage);
        expect(key).not.toBeNull();
        expect(typeof key).toBe('string');
      });
    });
  });

  describe('getUsageLabel', () => {
    it('should return the correct label for a valid key', () => {
      const result = UsagesUtils.getUsageLabel('mairie');
      expect(result).toBe(Usages.mairie);
    });

    it('should return the correct label for COLLEGE', () => {
      const result = UsagesUtils.getUsageLabel('college');
      expect(result).toBe(Usages.college);
    });

    it('should return the correct label for LYCEE', () => {
      const result = UsagesUtils.getUsageLabel('lycee');
      expect(result).toBe(Usages.lycee);
    });

    it('should handle all valid keys from the enum', () => {
      Object.keys(Usages).forEach((key) => {
        const label = UsagesUtils.getUsageLabel(key);
        expect(label).not.toBeNull();
        if (label !== null) {
          expect(Object.values(Usages)).toContain(label);
        }
      });
    });
  });

  describe('usageOptions', () => {
    it('should return an array of usage options', () => {
      const options = UsagesUtils.usageOptions;
      expect(Array.isArray(options)).toBe(true);
      expect(options.length).toBeGreaterThan(0);
    });

    it('should return options with correct structure', () => {
      const options = UsagesUtils.usageOptions;
      options.forEach((option: UsageOption) => {
        expect(option.value).toBeDefined();
        expect(option.label).toBeDefined();
        expect(option.icon).toBeDefined();
        expect(typeof option.value).toBe('string');
        expect(typeof option.label).toBe('string');
        expect(typeof option.icon).toBe('string');
      });
    });

    it('should return all usages from the enum', () => {
      const options = UsagesUtils.usageOptions;
      const usageKeys = Object.keys(Usages);
      expect(options.length).toBe(usageKeys.length);
    });

    it('should return options sorted alphabetically by normalized label', () => {
      const options = UsagesUtils.usageOptions;
      const labels = options.map((opt) =>
        opt.label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''),
      );
      const sortedLabels = [...labels].sort();
      expect(labels).toEqual(sortedLabels);
    });

    it('should include MAIRIE option with correct properties', () => {
      const options = UsagesUtils.usageOptions;
      const mairieOption = options.find((opt) => opt.value === 'mairie');
      expect(mairieOption).toBeDefined();
      expect(mairieOption?.label).toBe(Usages.mairie);
      expect(mairieOption?.icon).toBe(USAGE_ICONS['mairie']);
    });

    it('should include COLLEGE option with correct properties', () => {
      const options = UsagesUtils.usageOptions;
      const collegeOption = options.find((opt) => opt.value === 'college');
      expect(collegeOption).toBeDefined();
      expect(collegeOption?.label).toBe(Usages.college);
      expect(collegeOption?.icon).toBe(USAGE_ICONS['college']);
    });

    it('should map all icons correctly', () => {
      const options = UsagesUtils.usageOptions;
      options.forEach((option) => {
        const expectedIcon = USAGE_ICONS[option.value];
        expect(option.icon).toBe(expectedIcon);
      });
    });

    it('should handle accented characters in sorting', () => {
      const options = UsagesUtils.usageOptions;
      const equipementCulturelOption = options.find(
        (opt) => opt.value === 'equipement_culturel',
      );
      expect(equipementCulturelOption).toBeDefined();
      const index = options.indexOf(equipementCulturelOption!);
      expect(index).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Usages enum', () => {
    it('should have all expected usage types', () => {
      expect(Usages.mairie).toBe('Mairie');
      expect(Usages.administratif).toBe('Administratif et bureaux');
      expect(Usages.college).toBe('Collège');
      expect(Usages.lycee).toBe('Lycée');
      expect(Usages.ecole).toBe('Écoles (maternelle / primaire)');
      expect(Usages.piscine).toBe('Piscine / centre aquatique');
      expect(Usages.medico_social).toBe('Médico-social (dont EHPAD)');
      expect(Usages.etablissements_sanitaires).toBe(
        'Établissement sanitaire (dont hôpitaux)',
      );
      expect(Usages.cultuel).toBe('Lieux de culte');
      expect(Usages.logement_habitation).toBe('Logement');
      expect(Usages.restauration_collective).toBe('Restauration collective');
    });
  });
  describe('getUsageIcon', () => {
    it('should return valid icon names for all usage keys', () => {
      Object.keys(Usages).forEach((key) => {
        const icon = UsagesUtils.getUsageIcon(key as Usage);
        expect(icon).toBeDefined();
        expect(typeof icon).toBe('string');
        expect(icon.length).toBeGreaterThan(0);
      });
    });

    it('should return the same icon as USAGE_ICONS mapping', () => {
      Object.keys(Usages).forEach((key) => {
        const icon = UsagesUtils.getUsageIcon(key as Usage);
        expect(icon).toBe(USAGE_ICONS[key as Usage]);
      });
    });
  });

  describe('USAGE_ICONS mapping', () => {
    it('should have valid icon names', () => {
      Object.values(USAGE_ICONS).forEach((icon) => {
        expect(typeof icon).toBe('string');
        expect(icon.length).toBeGreaterThan(0);
      });
    });

    it('should map every enum key', () => {
      Object.keys(Usages).forEach((key) => {
        expect(USAGE_ICONS[key as Usage]).toBeDefined();
      });
    });
  });

  describe('getUsageColor', () => {
    it('should return a unique color for each usage', () => {
      const keys = Object.keys(Usages) as Usage[];
      const colors = keys.map((key) => UsagesUtils.getUsageColor(key));
      expect(new Set(colors).size).toBe(keys.length);
    });

    it('should return a valid CSS variable for all usages', () => {
      Object.keys(Usages).forEach((key) => {
        const color = UsagesUtils.getUsageColor(key as Usage);
        expect(color).toMatch(/^var\(--[a-z0-9-]+\)$/);
      });
    });

    it('should map every enum key in USAGE_COLORS', () => {
      Object.keys(Usages).forEach((key) => {
        expect(USAGE_COLORS[key as Usage]).toBeDefined();
      });
    });
  });

  describe('Integration tests', () => {
    it('should correctly convert from key to label and back', () => {
      const key: Usage = 'mairie';
      const label = UsagesUtils.getUsageLabel(key);
      const keyBack = UsagesUtils.getUsageKey(label);
      expect(keyBack).toBe(key as Usage);
    });

    it('should work with all enum values in round-trip conversion', () => {
      Object.keys(Usages).forEach((key) => {
        const label = UsagesUtils.getUsageLabel(key);
        const keyBack = UsagesUtils.getUsageKey(label);
        expect(keyBack).toBe(key as Usage);
      });
    });

    it('should provide consistent data between usageOptions and direct methods', () => {
      const options = UsagesUtils.usageOptions;
      options.forEach((option) => {
        const label = UsagesUtils.getUsageLabel(option.value);
        expect(label).toBe(option.label);

        const key = UsagesUtils.getUsageKey(option.label);
        expect(key).toBe(option.value as Usage);
      });
    });
  });
});
