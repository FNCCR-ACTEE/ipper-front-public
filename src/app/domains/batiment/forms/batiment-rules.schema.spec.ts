import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type FieldContext, form } from '@angular/forms/signals';
import { SirenLookupService } from '@domains/op/siren-lookup.service';
import { getMessageError } from '@shared/tools/error-messages';
import { SIREN_UNKNOWN_ERROR } from '@shared/tools/signal-async-validators';
import { Usage } from '@shared/tools/usages.utils';
import {
  applyAnneeConstructionRules,
  applyBatimentNomRules,
  applySirenRules,
  applySurfaceRules,
  applyUsageRules,
  BatimentNomRulesContext,
  BatimentSirenRulesOptions,
  DUPLICATE_BATIMENT_NAME_ERROR,
  SURFACE_CHAUFFEE_MAX_ERROR,
  SURFACE_PLANCHER_MIN_ERROR,
} from './batiment-rules.schema';

interface SurfaceModel {
  surfacePlancher: string;
  surfaceChauffee: string;
  estChauffeRefroidi: boolean | null;
}

function createNomForm(nom: string, context?: BatimentNomRulesContext) {
  const model = signal({ nom });
  return TestBed.runInInjectionContext(() =>
    form(model, (p) => applyBatimentNomRules(p.nom, context)),
  );
}

function createSurfaceForm(
  value: Partial<SurfaceModel>,
  surfacePlancherRequired = false,
) {
  const model = signal<SurfaceModel>({
    surfacePlancher: '',
    surfaceChauffee: '',
    estChauffeRefroidi: true,
    ...value,
  });
  return TestBed.runInInjectionContext(() =>
    form(model, (p) => applySurfaceRules(p, { surfacePlancherRequired })),
  );
}

function createAnneeForm(annee: string) {
  const model = signal({ annee });
  return TestBed.runInInjectionContext(() =>
    form(model, (p) => applyAnneeConstructionRules(p.annee)),
  );
}

function createUsageForm(usagePrincipal: Usage | null) {
  const model = signal({ usagePrincipal });
  return TestBed.runInInjectionContext(() =>
    form(model, (p) => applyUsageRules(p.usagePrincipal)),
  );
}

function errorKinds(errors: { kind: string }[]): string[] {
  return errors.map((error) => error.kind);
}

describe('batiment-rules.schema', () => {
  describe('applyBatimentNomRules', () => {
    it('accepts a valid name', () => {
      expect(createNomForm('Mairie').nom().valid()).toBe(true);
    });

    it('requires the name (ER_002)', () => {
      const errors = createNomForm('').nom().errors();
      expect(errorKinds(errors)).toEqual(['required']);
      expect(errors[0].message).toBe(getMessageError('ER_002'));
    });

    it('limits the name to 50 characters (ER_007)', () => {
      const errors = createNomForm('a'.repeat(51)).nom().errors();
      expect(errorKinds(errors)).toEqual(['maxLength']);
      expect(errors[0].message).toBe(getMessageError('ER_007', { max: 50 }));
    });

    it('refuses special characters (ER_008)', () => {
      const errors = createNomForm('Mairie <1>').nom().errors();
      expect(errorKinds(errors)).toEqual(['forbiddenSpecialChars']);
      expect(errors[0].message).toBe(getMessageError('ER_008'));
    });

    it('refuses a name already used when the context provides the other names (ER_021)', () => {
      const errors = createNomForm('mairie', { otherBatimentNames: () => ['Mairie'] })
        .nom()
        .errors();
      expect(errorKinds(errors)).toEqual([DUPLICATE_BATIMENT_NAME_ERROR]);
      expect(errors[0].message).toBe(getMessageError('ER_021'));
    });

    it('does not check uniqueness without context', () => {
      expect(createNomForm('Mairie').nom().valid()).toBe(true);
    });

    it('gives the field context to otherBatimentNames', () => {
      const otherBatimentNames = vi.fn(({ value }: FieldContext<string>) =>
        value() === 'mairie' ? ['Mairie'] : [],
      );
      const frm = createNomForm('mairie', { otherBatimentNames });
      expect(errorKinds(frm.nom().errors())).toEqual([DUPLICATE_BATIMENT_NAME_ERROR]);
      expect(otherBatimentNames).toHaveBeenCalled();
    });
  });

  describe('applySurfaceRules', () => {
    it('accepts valid surfaces', () => {
      const frm = createSurfaceForm({ surfacePlancher: '100', surfaceChauffee: '80' });
      expect(frm().valid()).toBe(true);
    });

    it('does not require the floor surface by default', () => {
      expect(createSurfaceForm({}).surfacePlancher().valid()).toBe(true);
    });

    it('requires the floor surface when asked (ER_002)', () => {
      const errors = createSurfaceForm({}, true).surfacePlancher().errors();
      expect(errorKinds(errors)).toEqual(['required']);
      expect(errors[0].message).toBe(getMessageError('ER_002'));
    });

    it('refuses a non numeric surface (ER_023)', () => {
      const errors = createSurfaceForm({ surfacePlancher: 'abc' })
        .surfacePlancher()
        .errors();
      expect(errorKinds(errors)).toContain('notANumber');
      expect(errors[0].message).toBe(getMessageError('ER_023'));
    });

    it('refuses a decimal surface (ER_013)', () => {
      const errors = createSurfaceForm({ surfacePlancher: '10.5' })
        .surfacePlancher()
        .errors();
      expect(errorKinds(errors)).toEqual(['integerRequired']);
      expect(errors[0].message).toBe(getMessageError('ER_013'));
    });

    it('refuses a surface below 1 (ER_047)', () => {
      const errors = createSurfaceForm({ surfacePlancher: '0' })
        .surfacePlancher()
        .errors();
      expect(errorKinds(errors)).toEqual(['min']);
      expect(errors[0].message).toBe(getMessageError('ER_047', { min: 1 }));
    });

    it('refuses a heated surface above the floor surface (ER_039)', () => {
      const errors = createSurfaceForm({ surfacePlancher: '100', surfaceChauffee: '120' })
        .surfaceChauffee()
        .errors();
      expect(errorKinds(errors)).toEqual([SURFACE_CHAUFFEE_MAX_ERROR]);
      expect(errors[0].message).toBe(getMessageError('ER_039'));
    });

    it('refuses a floor surface below the heated surface (ER_043)', () => {
      const errors = createSurfaceForm({ surfacePlancher: '100', surfaceChauffee: '120' })
        .surfacePlancher()
        .errors();
      expect(errorKinds(errors)).toEqual([SURFACE_PLANCHER_MIN_ERROR]);
      expect(errors[0].message).toBe(getMessageError('ER_043'));
    });

    it('does not compare the floor surface with the heated surface of a batiment that is not heated', () => {
      const frm = createSurfaceForm({
        surfacePlancher: '100',
        surfaceChauffee: '120',
        estChauffeRefroidi: false,
      });
      expect(frm.surfacePlancher().valid()).toBe(true);
    });

    it('does not compare the floor surface with a non numeric heated surface', () => {
      const frm = createSurfaceForm({ surfacePlancher: '100', surfaceChauffee: 'abc' });
      expect(errorKinds(frm.surfacePlancher().errors())).toEqual([]);
    });

    it('hides the heated surface when the batiment is neither heated nor cooled', () => {
      const frm = createSurfaceForm({
        surfacePlancher: '100',
        surfaceChauffee: '120',
        estChauffeRefroidi: false,
      });
      expect(frm.surfaceChauffee().hidden()).toBe(true);
      expect(frm().valid()).toBe(true);
    });

    it('requires the heated / cooled answer', () => {
      const errors = createSurfaceForm({ estChauffeRefroidi: null })
        .estChauffeRefroidi()
        .errors();
      expect(errorKinds(errors)).toEqual(['required']);
      expect(errors[0].message).toBe(getMessageError('ER_002'));
    });
  });

  describe('applyAnneeConstructionRules', () => {
    it('accepts an empty or valid year', () => {
      expect(createAnneeForm('').annee().valid()).toBe(true);
      expect(createAnneeForm('1990').annee().valid()).toBe(true);
    });

    it('refuses a malformed year (ER_016)', () => {
      const errors = createAnneeForm('99').annee().errors();
      expect(errorKinds(errors)).toEqual(['yearFormat']);
      expect(errors[0].message).toBe(getMessageError('ER_016'));
    });

    it('refuses a year after the current year (ER_024)', () => {
      const errors = createAnneeForm(`${new Date().getFullYear() + 1}`)
        .annee()
        .errors();
      expect(errorKinds(errors)).toEqual(['maxCurrentYear']);
      expect(errors[0].message).toBe(getMessageError('ER_024'));
    });
  });

  describe('applyUsageRules', () => {
    it('requires the main usage', () => {
      const errors = createUsageForm(null).usagePrincipal().errors();
      expect(errorKinds(errors)).toEqual(['required']);
      expect(errors[0].message).toBe(getMessageError('ER_002'));
    });

    it('accepts a filled usage', () => {
      expect(createUsageForm('autres').usagePrincipal().valid()).toBe(true);
    });
  });

  describe('applySirenRules', () => {
    const resolve = vi.fn();

    beforeEach(() => {
      vi.useFakeTimers();
      resolve.mockReset();
      TestBed.configureTestingModule({
        providers: [{ provide: SirenLookupService, useValue: { resolve } }],
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    function createSirenForm(
      sirenProprietaire: string,
      sirenOccupant = '',
      options?: BatimentSirenRulesOptions,
    ) {
      const model = signal({ sirenProprietaire, sirenOccupant });
      return TestBed.runInInjectionContext(() =>
        form(model, (p) => applySirenRules(p, options)),
      );
    }

    it('accepts empty SIRENs', () => {
      expect(createSirenForm('')().valid()).toBe(true);
      expect(resolve).not.toHaveBeenCalled();
    });

    it('refuses a malformed SIREN (ER_032)', () => {
      const errors = createSirenForm('12345').sirenProprietaire().errors();
      expect(errorKinds(errors)).toContain('invalidSirenFormat');
      expect(errors[0].message).toBe(getMessageError('ER_032'));
    });

    it('accepts a private SIREN on both fields', async () => {
      resolve.mockResolvedValue({ id: '479766842', nom: 'CAPGEMINI' });
      const frm = createSirenForm('479766842', '552100554');

      await vi.advanceTimersByTimeAsync(300);
      TestBed.tick();
      await vi.runAllTimersAsync();

      expect(frm.sirenProprietaire().valid()).toBe(true);
      expect(frm.sirenOccupant().valid()).toBe(true);
      expect(resolve).toHaveBeenCalledWith('479766842');
      expect(resolve).toHaveBeenCalledWith('552100554');
    });

    it('refuses an unknown SIREN (ER_033) on both fields', async () => {
      resolve.mockRejectedValue(new Error('not found'));
      const frm = createSirenForm('123456789', '987654321');

      await vi.advanceTimersByTimeAsync(300);
      TestBed.tick();
      await vi.runAllTimersAsync();

      for (const field of [frm.sirenProprietaire, frm.sirenOccupant]) {
        const errors = field().errors();
        expect(errorKinds(errors)).toEqual([SIREN_UNKNOWN_ERROR]);
        expect(errors[0].message).toBe(getMessageError('ER_033'));
      }
    });

    it('does not look up untouched SIRENs when the lookup is restricted to dirty fields', async () => {
      const frm = createSirenForm('123456789', '987654321', {
        lookupOnlyWhenDirty: true,
      });

      await vi.advanceTimersByTimeAsync(300);
      TestBed.tick();
      await vi.runAllTimersAsync();

      expect(resolve).not.toHaveBeenCalled();
      expect(frm().valid()).toBe(true);
    });
  });
});
