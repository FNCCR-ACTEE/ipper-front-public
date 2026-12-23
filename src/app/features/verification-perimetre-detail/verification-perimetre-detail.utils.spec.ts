import { VERIFICATION_DETAIL_FIXTURE } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.fixture';
import {
  buildPerimetreFileName,
  formatCollectivitesLabel,
  perimetreToRows,
  toEnfantViews,
} from './verification-perimetre-detail.utils';

describe('verification-perimetre-detail utils', () => {
  const { enfants, enfantsActuels } = VERIFICATION_DETAIL_FIXTURE;

  it('should sort the children by name and flag the ones missing from the other perimeter', () => {
    expect(toEnfantViews(enfants, enfantsActuels, 'ajoute')).toEqual([
      {
        siren: '214900023',
        nom: "Commune d'Allonnes",
        label: "Commune d'Allonnes",
        diff: 'ajoute',
      },
      {
        siren: '214900015',
        nom: 'Commune de Saumur',
        label: 'Commune de Saumur',
        diff: 'conserve',
      },
    ]);
  });

  it('should label a child whose SIREN is no longer known', () => {
    expect(toEnfantViews(enfantsActuels, enfants, 'retire')).toEqual([
      {
        siren: '214900015',
        nom: 'Commune de Saumur',
        label: 'Commune de Saumur',
        diff: 'conserve',
      },
      { siren: '214900031', nom: null, label: 'SIREN non référencé', diff: 'retire' },
    ]);
  });

  it('should agree the collectivités label in number', () => {
    expect(formatCollectivitesLabel(0, 'ajoutée')).toBe('0 collectivité ajoutée');
    expect(formatCollectivitesLabel(1, 'retirée')).toBe('1 collectivité retirée');
    expect(formatCollectivitesLabel(3, 'ajoutée')).toBe('3 collectivités ajoutées');
  });

  it('should export the perimeter as SIREN / Nom rows with a header, raw SIREN first', () => {
    expect(perimetreToRows(toEnfantViews(enfantsActuels, enfants, 'retire'))).toEqual([
      ['SIREN', 'Nom'],
      ['214900015', 'Commune de Saumur'],
      ['214900031', ''],
    ]);
  });

  it('should name the CSV after the perimeter, the OP parent and the export day', () => {
    expect(buildPerimetreFileName('confirme', '200000172', new Date(2026, 10, 3))).toBe(
      'perimetre-confirme_200000172_03-11-2026.csv',
    );
    expect(buildPerimetreFileName('precedent', '200000172', new Date(2026, 10, 3))).toBe(
      'perimetre-precedent_200000172_03-11-2026.csv',
    );
  });
});
