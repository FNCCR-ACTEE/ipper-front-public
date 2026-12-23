import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type FieldContext, form } from '@angular/forms/signals';

import { getMessageError } from './error-messages';
import {
  alphanumericWithHyphen,
  booleanRequired,
  integer,
  maxDecimals,
  maxNumberOfField,
  minNumberOfField,
  positiveNumber,
  unique,
} from './signal-validators';

type BooleanRequiredOptions = Parameters<typeof booleanRequired>[1];
type BooleanFieldValue = boolean | null;

function createBooleanRequiredForm(
  initialValue: boolean | null | undefined,
  options?: BooleanRequiredOptions,
) {
  const model = signal<{ field: BooleanFieldValue }>({
    field: initialValue as BooleanFieldValue,
  });
  const frm = TestBed.runInInjectionContext(() =>
    form(model, (p) => booleanRequired(p.field, options)),
  );
  return { model, form: frm };
}

function createIntegerForm(initialValue: string) {
  const model = signal({ field: initialValue });
  const frm = TestBed.runInInjectionContext(() => form(model, (p) => integer(p.field)));
  return { model, form: frm };
}

function createPositiveNumberForm(initialValue: string) {
  const model = signal({ field: initialValue });
  const frm = TestBed.runInInjectionContext(() =>
    form(model, (p) => positiveNumber(p.field)),
  );
  return { model, form: frm };
}

function createMaxDecimalsForm(initialValue: string, max: number) {
  const model = signal({ field: initialValue });
  const frm = TestBed.runInInjectionContext(() =>
    form(model, (p) => maxDecimals(p.field, max)),
  );
  return { model, form: frm };
}

function createNumberOfFieldForm(
  validator: typeof maxNumberOfField,
  field: string,
  other: string,
) {
  const model = signal({ field, other });
  return TestBed.runInInjectionContext(() =>
    form(model, (p) =>
      validator(p.field, p.other, { kind: 'compare', message: 'Erreur' }),
    ),
  );
}

describe('signal-validators', () => {
  describe('maxNumberOfField / minNumberOfField', () => {
    it('should refuse a value above the other field with maxNumberOfField', () => {
      expect(
        createNumberOfFieldForm(maxNumberOfField, '120', '100').field().valid(),
      ).toBe(false);
      expect(
        createNumberOfFieldForm(maxNumberOfField, '100', '100').field().valid(),
      ).toBe(true);
    });

    it('should refuse a value below the other field with minNumberOfField', () => {
      const errors = createNumberOfFieldForm(minNumberOfField, '80', '100')
        .field()
        .errors();
      expect(errors.map((error) => error.kind)).toEqual(['compare']);
      expect(errors[0].message).toBe('Erreur');
      expect(
        createNumberOfFieldForm(minNumberOfField, '100', '100').field().valid(),
      ).toBe(true);
    });

    it('should ignore an empty or non numeric value on either side', () => {
      for (const [field, other] of [
        ['', '100'],
        ['80', ''],
        ['abc', '100'],
        ['80', 'abc'],
      ]) {
        expect(
          createNumberOfFieldForm(minNumberOfField, field, other).field().valid(),
        ).toBe(true);
      }
    });
  });

  describe('integer', () => {
    it('should be valid for null value', () => {
      const { model, form: frm } = createIntegerForm('0');
      model.set({ field: null as unknown as string });
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for empty string', () => {
      const { form: frm } = createIntegerForm('');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for integer', () => {
      const { form: frm } = createIntegerForm('123');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for zero', () => {
      const { form: frm } = createIntegerForm('0');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for negative integer', () => {
      const { form: frm } = createIntegerForm('-42');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be invalid for decimal number', () => {
      const { form: frm } = createIntegerForm('123.45');
      expect(frm.field().valid()).toBe(false);
    });

    it('should be invalid for non-numeric string', () => {
      const { form: frm } = createIntegerForm('abc');
      expect(frm.field().valid()).toBe(false);
    });

    it('should be valid for large integer', () => {
      const { form: frm } = createIntegerForm('999999999');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be invalid after updating to a decimal value', () => {
      const { model, form: frm } = createIntegerForm('10');
      expect(frm.field().valid()).toBe(true);

      model.set({ field: '10.5' });
      expect(frm.field().valid()).toBe(false);
    });

    it('should recover validity after updating back to integer', () => {
      const { model, form: frm } = createIntegerForm('10.5');
      expect(frm.field().valid()).toBe(false);

      model.set({ field: '10' });
      expect(frm.field().valid()).toBe(true);
    });
  });

  describe('positiveNumber', () => {
    it('should be valid for null value', () => {
      const { model, form: frm } = createPositiveNumberForm('0');
      model.set({ field: null as unknown as string });
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for zero', () => {
      const { form: frm } = createPositiveNumberForm('0');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for positive integer', () => {
      const { form: frm } = createPositiveNumberForm('123');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for positive decimal', () => {
      const { form: frm } = createPositiveNumberForm('123.45');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for string positive number', () => {
      const { form: frm } = createPositiveNumberForm('123');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be invalid for negative integer', () => {
      const { form: frm } = createPositiveNumberForm('-5');
      expect(frm.field().valid()).toBe(false);
    });

    it('should be invalid for negative decimal', () => {
      const { form: frm } = createPositiveNumberForm('-123.45');
      expect(frm.field().valid()).toBe(false);
    });

    it('should be invalid for string negative number', () => {
      const { form: frm } = createPositiveNumberForm('-42');
      expect(frm.field().valid()).toBe(false);
    });

    it('should be valid for very small positive number', () => {
      const { form: frm } = createPositiveNumberForm('0.001');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be invalid after updating to negative value', () => {
      const { model, form: frm } = createPositiveNumberForm('10');
      expect(frm.field().valid()).toBe(true);

      model.set({ field: '-1' });
      expect(frm.field().valid()).toBe(false);
    });

    it('should recover validity after updating back to positive', () => {
      const { model, form: frm } = createPositiveNumberForm('-5');
      expect(frm.field().valid()).toBe(false);

      model.set({ field: '5' });
      expect(frm.field().valid()).toBe(true);
    });
  });

  describe('maxDecimals', () => {
    it('should be valid for null value', () => {
      const { model, form: frm } = createMaxDecimalsForm('0', 2);
      model.set({ field: null as unknown as string });
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for empty string', () => {
      const { form: frm } = createMaxDecimalsForm('', 2);
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for integer (0 decimals)', () => {
      const { form: frm } = createMaxDecimalsForm('123', 2);
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for number with 1 decimal when max is 2', () => {
      const { form: frm } = createMaxDecimalsForm('123.4', 2);
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for number with exactly max decimals', () => {
      const { form: frm } = createMaxDecimalsForm('123.45', 2);
      expect(frm.field().valid()).toBe(true);
    });

    it('should be invalid for number exceeding max decimals', () => {
      const { form: frm } = createMaxDecimalsForm('123.456', 2);
      expect(frm.field().valid()).toBe(false);
    });

    it('should be valid for string with comma separator within limit', () => {
      const { form: frm } = createMaxDecimalsForm('123,45', 2);
      expect(frm.field().valid()).toBe(true);
    });

    it('should be invalid for string with comma separator exceeding limit', () => {
      const { form: frm } = createMaxDecimalsForm('123,456', 2);
      expect(frm.field().valid()).toBe(false);
    });

    it('should be valid for string with dot separator within limit', () => {
      const { form: frm } = createMaxDecimalsForm('123.45', 2);
      expect(frm.field().valid()).toBe(true);
    });

    it('should be invalid for string with dot separator exceeding limit', () => {
      const { form: frm } = createMaxDecimalsForm('123.456', 2);
      expect(frm.field().valid()).toBe(false);
    });

    it('should be valid for non-numeric string (no decimal point)', () => {
      const { form: frm } = createMaxDecimalsForm('abc', 2);
      expect(frm.field().valid()).toBe(true);
    });

    it('should work with maxDecimals(0) for integer validation', () => {
      const { model, form: frm } = createMaxDecimalsForm('123', 0);
      expect(frm.field().valid()).toBe(true);

      model.set({ field: '123.1' });
      expect(frm.field().valid()).toBe(false);
    });

    it('should work with maxDecimals(3) for more decimals', () => {
      const { model, form: frm } = createMaxDecimalsForm('123.456', 3);
      expect(frm.field().valid()).toBe(true);

      model.set({ field: '123.4567' });
      expect(frm.field().valid()).toBe(false);
    });

    it('should be invalid after updating to exceed max decimals', () => {
      const { model, form: frm } = createMaxDecimalsForm('1.5', 2);
      expect(frm.field().valid()).toBe(true);

      model.set({ field: '1.555' });
      expect(frm.field().valid()).toBe(false);
    });

    it('should recover validity after updating within limit', () => {
      const { model, form: frm } = createMaxDecimalsForm('1.555', 2);
      expect(frm.field().valid()).toBe(false);

      model.set({ field: '1.55' });
      expect(frm.field().valid()).toBe(true);
    });
  });

  describe('booleanRequired', () => {
    it('should be valid when value is true', () => {
      const { form: frm } = createBooleanRequiredForm(true);
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid when value is false', () => {
      const { form: frm } = createBooleanRequiredForm(false);
      expect(frm.field().valid()).toBe(true);
    });

    it('should be invalid when value is null', () => {
      const { form: frm } = createBooleanRequiredForm(null);
      expect(frm.field().valid()).toBe(false);
    });

    it('should be valid when "when" returns false even with null value', () => {
      const { form: frm } = createBooleanRequiredForm(null, {
        when: () => false,
      });
      expect(frm.field().valid()).toBe(true);
    });

    it('should be invalid when "when" returns true and value is null', () => {
      const { form: frm } = createBooleanRequiredForm(null, {
        when: () => true,
      });
      expect(frm.field().valid()).toBe(false);
    });

    it('should expose required=true on field state when "when" returns true', () => {
      const { form: frm } = createBooleanRequiredForm(true, {
        when: () => true,
      });
      expect(frm.field().required()).toBe(true);
    });

    it('should expose required=false on field state when "when" returns false', () => {
      const { form: frm } = createBooleanRequiredForm(true, {
        when: () => false,
      });
      expect(frm.field().required()).toBe(false);
    });

    it('should expose required=true on field state when no "when" is provided', () => {
      const { form: frm } = createBooleanRequiredForm(true);
      expect(frm.field().required()).toBe(true);
    });

    it('should propagate custom message in the error', () => {
      const { form: frm } = createBooleanRequiredForm(null, {
        message: 'Ce champ est requis',
      });
      expect(
        frm
          .field()
          .errors()
          .some((e) => e.message === 'Ce champ est requis'),
      ).toBe(true);
    });

    it('should recover validity after switching from null to false', () => {
      const { model, form: frm } = createBooleanRequiredForm(null);
      expect(frm.field().valid()).toBe(false);

      model.set({ field: false });
      expect(frm.field().valid()).toBe(true);
    });

    it('should become invalid after switching from true to null', () => {
      const { model, form: frm } = createBooleanRequiredForm(true);
      expect(frm.field().valid()).toBe(true);

      model.set({ field: null });
      expect(frm.field().valid()).toBe(false);
    });
  });

  describe('alphanumericWithHyphen', () => {
    function createForm(initialValue: string) {
      const model = signal({ field: initialValue });
      const frm = TestBed.runInInjectionContext(() =>
        form(model, (p) => alphanumericWithHyphen(p.field)),
      );
      return { model, form: frm };
    }

    it('should be valid for empty string', () => {
      const { form: frm } = createForm('');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid for letters and digits', () => {
      const { form: frm } = createForm('PDL123abc');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be valid when hyphen is present', () => {
      const { form: frm } = createForm('PDL-123-ABC');
      expect(frm.field().valid()).toBe(true);
    });

    it('should be invalid when space is present', () => {
      const { form: frm } = createForm('PDL 123');
      expect(frm.field().valid()).toBe(false);
      expect(frm.field().errors()[0].kind).toBe('invalidPdlIdentifierFormat');
      expect(frm.field().errors()[0].message).toBe(getMessageError('ER_038'));
    });

    it('should be invalid for other punctuation', () => {
      const { form: frm } = createForm('PDL_123');
      expect(frm.field().valid()).toBe(false);
    });
  });

  describe('unique', () => {
    const options = { kind: 'taken', message: 'Déjà pris' };

    function createUniqueForm(
      initialValue: string,
      existingValues: Parameters<typeof unique>[1],
    ) {
      const model = signal({ field: initialValue });
      return TestBed.runInInjectionContext(() =>
        form(model, (p) => unique(p.field, existingValues, options)),
      );
    }

    it('should be invalid when the value is already taken, ignoring case and spaces', () => {
      const frm = createUniqueForm(' mairie', () => ['Mairie']);
      expect(frm.field().errors()[0].kind).toBe(options.kind);
      expect(frm.field().errors()[0].message).toBe(options.message);
    });

    it('should be valid when the value is free', () => {
      expect(
        createUniqueForm('Annexe', () => ['Mairie'])
          .field()
          .valid(),
      ).toBe(true);
    });

    it('should be valid for an empty value', () => {
      expect(
        createUniqueForm('', () => [''])
          .field()
          .valid(),
      ).toBe(true);
    });

    it('should give the field context to the existing values provider', () => {
      const existingValues = vi.fn((ctx: FieldContext<string>) => [ctx.value()]);
      const frm = createUniqueForm('Mairie', existingValues);
      expect(frm.field().valid()).toBe(false);
      expect(existingValues).toHaveBeenCalled();
    });
  });
});
