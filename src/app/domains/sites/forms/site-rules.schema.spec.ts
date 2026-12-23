import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { getMessageError } from '@shared/tools/error-messages';
import { applySiteNomRules } from './site-rules.schema';

function createNomForm(nom: string) {
  const model = signal({ nom });
  return TestBed.runInInjectionContext(() =>
    form(model, (p) => applySiteNomRules(p.nom)),
  );
}

function errorKinds(errors: { kind: string }[]): string[] {
  return errors.map((error) => error.kind);
}

describe('site-rules.schema', () => {
  describe('applySiteNomRules', () => {
    it('should accept a valid name', () => {
      expect(createNomForm('Mairie').nom().valid()).toBe(true);
    });

    it('should require the name (ER_002)', () => {
      const errors = createNomForm('').nom().errors();
      expect(errorKinds(errors)).toEqual(['required']);
      expect(errors[0].message).toBe(getMessageError('ER_002'));
    });

    it('should limit the name to 50 characters (ER_007)', () => {
      const errors = createNomForm('a'.repeat(51)).nom().errors();
      expect(errorKinds(errors)).toEqual(['maxLength']);
      expect(errors[0].message).toBe(getMessageError('ER_007', { max: 50 }));
    });

    it('should accept a 50-character name', () => {
      expect(createNomForm('a'.repeat(50)).nom().valid()).toBe(true);
    });

    it('should reject special characters (ER_008)', () => {
      const errors = createNomForm('Mairie <script>').nom().errors();
      expect(errorKinds(errors)).toEqual(['forbiddenSpecialChars']);
      expect(errors[0].message).toBe(getMessageError('ER_008'));
    });
  });
});
