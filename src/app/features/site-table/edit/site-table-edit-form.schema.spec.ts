import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { SirenLookupService } from '@domains/op/siren-lookup.service';
import { DUPLICATE_BATIMENT_NAME_ERROR } from '@domains/batiment/forms/batiment-rules.schema';
import { getMessageError } from '@shared/tools/error-messages';
import { RowFormModel } from './site-table-edit-form.model';
import { siteTableEditRowSchema } from './site-table-edit-form.schema';
import { toRowFormModel } from './site-table-edit-form.utils';
import { buildEditRow, NO_OTHER_BATIMENT_NAMES } from './site-table-edit.mock';

const site = buildEditRow('site-1', { nom: 'Mairie' });
const batiment = buildEditRow('bat-1', {
  nom: 'Annexe',
  isSubRow: true,
  siteId: 'site-1',
  surface: 150,
  estChauffeRefroidi: true,
  surfaceChauffee: 100,
  anneeConstruction: 1998,
});

function createBatimentForm(
  overrides: Partial<RowFormModel>,
  context = NO_OTHER_BATIMENT_NAMES,
) {
  return createRowForms([{ ...toRowFormModel(batiment), ...overrides }], context)[0];
}

function createRowForms(rows: RowFormModel[], context = NO_OTHER_BATIMENT_NAMES) {
  return TestBed.runInInjectionContext(() =>
    rows.map((row) => form(signal(row), (p) => siteTableEditRowSchema(p, context))),
  );
}

function allValid(rowForms: ReturnType<typeof createRowForms>): boolean {
  return rowForms.every((rowForm) => rowForm().valid());
}

describe('site-table-edit-form.schema', () => {
  describe('siteTableEditRowSchema', () => {
    const invalidNames: [string, string, string][] = [
      ['an empty name', '', getMessageError('ER_002')],
      ['a too long name', 'a'.repeat(51), getMessageError('ER_007', { max: 50 })],
      ['forbidden characters', 'Mairie <b>', getMessageError('ER_008')],
    ];
    for (const [label, nom, message] of invalidNames) {
      it(`refuses ${label} for sites and batiments`, () => {
        const rowForms = createRowForms([
          { ...toRowFormModel(site), nom },
          { ...toRowFormModel(batiment), nom },
        ]);

        expect(rowForms[0].nom().errors()[0].message).toBe(message);
        expect(rowForms[1].nom().errors()[0].message).toBe(message);
      });
    }

    it('accepts valid names', () => {
      const rowForms = createRowForms([toRowFormModel(site), toRowFormModel(batiment)]);

      expect(allValid(rowForms)).toBe(true);
    });

    const invalidNumbers: [
      string,
      'surfacePlancher' | 'anneeConstruction',
      string,
      string,
    ][] = [
      ['an empty surface', 'surfacePlancher', '', getMessageError('ER_002')],
      ['a non numeric surface', 'surfacePlancher', 'abc', getMessageError('ER_023')],
      ['a decimal surface', 'surfacePlancher', '150.5', getMessageError('ER_013')],
      [
        'a surface below 1',
        'surfacePlancher',
        '0',
        getMessageError('ER_047', { min: 1 }),
      ],
      ['a malformed year', 'anneeConstruction', '98', getMessageError('ER_016')],
      ['a future year', 'anneeConstruction', '2999', getMessageError('ER_024')],
    ];
    for (const [label, field, value, message] of invalidNumbers) {
      it(`refuses ${label} for a batiment`, () => {
        const row = createBatimentForm({ [field]: value });

        expect(row[field]().errors()[0].message).toBe(message);
      });
    }

    it('refuses a heated surface above the surface and the mirrored surface', () => {
      const heated = createBatimentForm({ surfaceChauffee: '200' });
      const lowered = createBatimentForm({ surfacePlancher: '50' });

      expect(heated.surfaceChauffee().errors()[0].message).toBe(
        getMessageError('ER_039'),
      );
      expect(lowered.surfacePlancher().errors()[0].message).toBe(
        getMessageError('ER_043'),
      );
    });

    it('hides and skips the heated surface of a batiment neither heated nor cooled', () => {
      const row = createBatimentForm({
        estChauffeRefroidi: false,
        surfaceChauffee: '9.5',
      });

      expect(row.surfaceChauffee().hidden()).toBe(true);
      expect(row().valid()).toBe(true);
    });

    it('requires the heating answer of a batiment (ER_002)', () => {
      const row = createBatimentForm({ estChauffeRefroidi: null });

      expect(row.estChauffeRefroidi().errors()[0].message).toBe(
        getMessageError('ER_002'),
      );
    });

    it('does not apply the batiment rules to a site', () => {
      const rowForms = createRowForms([
        { ...toRowFormModel(site), surfacePlancher: '', anneeConstruction: '98' },
      ]);

      expect(allValid(rowForms)).toBe(true);
    });
  });

  describe('batiment name uniqueness', () => {
    it('refuses a name already used by another batiment of the site (ER_021)', () => {
      const row = createBatimentForm(
        { nom: ' annexe' },
        { otherBatimentNames: () => ['Annexe'] },
      );

      const errors = row.nom().errors();
      expect(errors[0].kind).toBe(DUPLICATE_BATIMENT_NAME_ERROR);
      expect(errors[0].message).toBe(getMessageError('ER_021'));
    });

    it('asks the other names of the batiment site only', () => {
      const otherBatimentNames = vi.fn(() => []);
      const rowForms = createRowForms([toRowFormModel(site), toRowFormModel(batiment)], {
        otherBatimentNames,
      });

      expect(allValid(rowForms)).toBe(true);
      expect(otherBatimentNames).toHaveBeenCalledWith('site-1', 'bat-1');
      expect(otherBatimentNames).not.toHaveBeenCalledWith(null, 'site-1');
    });
  });

  describe('SIREN cells', () => {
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

    const typeSiren = (row: ReturnType<typeof createBatimentForm>, value: string) => {
      row.sirenProprietaire().value.set(value);
      row.sirenProprietaire().markAsDirty();
      TestBed.tick();
    };

    it('refuses a malformed SIREN (ER_032)', () => {
      const row = createBatimentForm({});
      typeSiren(row, '12345');

      expect(row.sirenProprietaire().errors()[0].message).toBe(getMessageError('ER_032'));
      expect(resolve).not.toHaveBeenCalled();
    });

    it('keeps a modified SIREN pending during the lookup, then refuses it when unknown (ER_033)', async () => {
      resolve.mockRejectedValue(new Error('not found'));
      const row = createBatimentForm({});
      typeSiren(row, '123456789');

      expect(row.sirenProprietaire().pending()).toBe(true);
      await vi.advanceTimersByTimeAsync(300);
      TestBed.tick();

      expect(resolve).toHaveBeenCalledExactlyOnceWith('123456789');
      expect(row.sirenProprietaire().pending()).toBe(false);
      expect(row.sirenProprietaire().errors()[0].message).toBe(getMessageError('ER_033'));
    });

    it('does not look up an untouched SIREN', async () => {
      const row = createBatimentForm({
        sirenProprietaire: '219400801',
        sirenOccupant: '219400802',
      });
      TestBed.tick();

      await vi.advanceTimersByTimeAsync(300);

      expect(resolve).not.toHaveBeenCalled();
      expect(row().valid()).toBe(true);
    });

    it('does not apply the SIREN rules to a site', () => {
      const rowForms = createRowForms([
        { ...toRowFormModel(site), sirenProprietaire: '12345' },
      ]);

      expect(allValid(rowForms)).toBe(true);
    });
  });
});
