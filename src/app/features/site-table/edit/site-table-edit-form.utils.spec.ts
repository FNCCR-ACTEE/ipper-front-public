import {
  hydrateUntouched,
  normalizeCellValue,
  toRowFormModel,
} from './site-table-edit-form.utils';
import { buildEditRow } from './site-table-edit.mock';

const site = buildEditRow('site-1', { nom: 'Mairie' });
const batiment = buildEditRow('bat-1', {
  nom: 'Annexe',
  isSubRow: true,
  siteId: 'site-1',
});

describe('site-table-edit-form.utils', () => {
  describe('toRowFormModel', () => {
    it('maps a site row and a batiment row', () => {
      const siteRow = toRowFormModel(site);
      const batimentRow = toRowFormModel(batiment);

      expect([siteRow.id, siteRow.kind, siteRow.siteId, siteRow.nom]).toEqual([
        'site-1',
        'site',
        null,
        'Mairie',
      ]);
      expect([
        batimentRow.id,
        batimentRow.kind,
        batimentRow.siteId,
        batimentRow.nom,
      ]).toEqual(['bat-1', 'batiment', 'site-1', 'Annexe']);
    });

    it('maps the HPE level, as not filled when the row has none', () => {
      expect(
        toRowFormModel(buildEditRow('bat-2', { niveauHpe: 'atteint' })).niveauHpe,
      ).toBe('atteint');
      expect(toRowFormModel(buildEditRow('bat-3', { niveauHpe: null })).niveauHpe).toBe(
        'non_renseigne',
      );
    });

    it('maps the usage and the heating, with an empty usage when there is none', () => {
      const chauffe = toRowFormModel(
        buildEditRow('bat-2', { usage: 'mairie', estChauffeRefroidi: false }),
      );
      const sansUsage = toRowFormModel(buildEditRow('bat-3', { usage: '' }));

      expect([chauffe.usagePrincipal, chauffe.estChauffeRefroidi]).toEqual([
        'mairie',
        false,
      ]);
      expect([sansUsage.usagePrincipal, sansUsage.estChauffeRefroidi]).toEqual([
        '',
        null,
      ]);
    });
  });

  describe('toRowFormModel SIREN fields', () => {
    it('maps the SIRENs of a batiment, with an empty text when there is none', () => {
      const row = toRowFormModel(
        buildEditRow('bat-2', { isSubRow: true, sirenProprietaire: '219400801' }),
      );

      expect([row.sirenProprietaire, row.sirenOccupant]).toEqual(['219400801', '']);
    });
  });

  describe('toRowFormModel numeric fields', () => {
    it('maps the numbers of a batiment as text', () => {
      const row = toRowFormModel(
        buildEditRow('bat-2', {
          isSubRow: true,
          surface: 150,
          surfaceChauffee: 100,
          anneeConstruction: 1998,
        }),
      );

      expect([row.surfacePlancher, row.surfaceChauffee, row.anneeConstruction]).toEqual([
        '150',
        '100',
        '1998',
      ]);
    });

    it('maps a zero or missing surface and year to an empty input', () => {
      const row = toRowFormModel(
        buildEditRow('bat-2', { isSubRow: true, surface: 0, anneeConstruction: null }),
      );

      expect([row.surfacePlancher, row.anneeConstruction]).toEqual(['', '']);
    });

    it('keeps a zero heated surface and leaves a missing one empty', () => {
      const zero = toRowFormModel(
        buildEditRow('bat-2', { isSubRow: true, surfaceChauffee: 0 }),
      );
      const missing = toRowFormModel(
        buildEditRow('bat-3', { isSubRow: true, surfaceChauffee: null }),
      );

      expect([zero.surfaceChauffee, missing.surfaceChauffee]).toEqual(['0', '']);
    });

    it('leaves the surface of a site row empty', () => {
      expect(
        toRowFormModel(buildEditRow('site-2', { surface: 900 })).surfacePlancher,
      ).toBe('');
    });
  });

  describe('normalizeCellValue', () => {
    it('trims a text value', () => {
      expect(normalizeCellValue('nom', '  Mairie ')).toBe('Mairie');
    });

    it('writes a valid number in its canonical form', () => {
      expect(normalizeCellValue('surfacePlancher', ' 0150 ')).toBe('150');
      expect(normalizeCellValue('anneeConstruction', '1998.0')).toBe('1998');
    });

    it('keeps an empty or invalid number as typed', () => {
      expect(normalizeCellValue('surfacePlancher', '')).toBe('');
      expect(normalizeCellValue('surfacePlancher', '150.5')).toBe('150.5');
      expect(normalizeCellValue('surfaceChauffee', '150,5')).toBe('150,5');
    });

    it('removes the spaces of a valid SIREN', () => {
      expect(normalizeCellValue('sirenProprietaire', ' 219 400 801 ')).toBe('219400801');
    });

    it('keeps an empty or invalid SIREN as typed', () => {
      expect(normalizeCellValue('sirenOccupant', '')).toBe('');
      expect(normalizeCellValue('sirenOccupant', '219 40 0801')).toBe('219 40 0801');
    });

    it('keeps a value that is not text', () => {
      expect(normalizeCellValue('estChauffeRefroidi', false)).toBe(false);
    });
  });

  describe('hydrateUntouched', () => {
    it('keeps the same row reference when nothing changed', () => {
      const model = toRowFormModel(site);

      expect(hydrateUntouched(model, site, site)).toBe(model);
    });

    it('hydrates an untouched row by spreading it', () => {
      const model = toRowFormModel(site);
      const renamed = { ...site, nom: 'Mairie annexe' };

      const next = hydrateUntouched(model, site, renamed);

      expect(next).not.toBe(model);
      expect(next.nom).toBe('Mairie annexe');
    });

    it('keeps the value typed by the user when the entity changes', () => {
      const typed = { ...toRowFormModel(site), nom: 'Saisie en cours' };
      const renamed = { ...site, nom: 'Renommé ailleurs' };

      const next = hydrateUntouched(typed, site, renamed);

      expect(next).toBe(typed);
      expect(next.nom).toBe('Saisie en cours');
    });

    it('hydrates the untouched fields of a row and keeps the field typed by the user', () => {
      const typed = { ...toRowFormModel(site), nom: 'Saisie en cours' };
      const updated = { ...site, nom: 'Renommé ailleurs', usage: 'mairie' };

      const next = hydrateUntouched(typed, site, updated);

      expect([next.nom, next.usagePrincipal]).toEqual(['Saisie en cours', 'mairie']);
    });

    it('hydrates an untouched numeric field', () => {
      const bat = buildEditRow('bat-2', { isSubRow: true, surface: 150 });

      const next = hydrateUntouched(toRowFormModel(bat), bat, { ...bat, surface: 1250 });

      expect(next.surfacePlancher).toBe('1250');
    });

    it('hydrates nothing without a previous source', () => {
      const model = toRowFormModel(site);

      expect(hydrateUntouched(model, undefined, { ...site, nom: 'Autre' })).toBe(model);
    });
  });
});
