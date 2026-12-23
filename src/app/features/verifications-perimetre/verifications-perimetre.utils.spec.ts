import {
  VERIFICATION_FIXTURE,
  VERIFICATION_VERIFIEE_FIXTURE,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.fixture';
import {
  getEmptyTableMessage,
  toStatutFilterOptions,
  verificationToRow,
} from './verifications-perimetre.utils';

describe('verifications-perimetre utils', () => {
  it('should map a request to a table row', () => {
    expect(verificationToRow(VERIFICATION_FIXTURE)).toMatchObject({
      id: 'verif-1',
      opNom: 'CA Saumur Val de Loire',
      declarant: 'Dupont Jeanne',
      declaredByEmail: 'jeanne.dupont@saumur.fr',
      sourceLabel: 'Import membre',
      statut: { label: 'À vérifier', iconName: 'hourglass' },
      isAVerifier: true,
    });
    expect(verificationToRow(VERIFICATION_VERIFIEE_FIXTURE)).toMatchObject({
      sourceLabel: 'Liste Banatic confirmée',
      statut: { label: 'Vérifié' },
      isAVerifier: false,
    });
  });

  it('should fall back to the SIREN and an empty email on a row without them', () => {
    const row = verificationToRow({
      ...VERIFICATION_FIXTURE,
      opNom: null,
      declaredByEmail: null,
    });

    expect(row.opNom).toBe('200000172');
    expect(row.declaredByEmail).toBe('');
  });

  it('should list the status filters with their counts, "all" first', () => {
    const options = toStatutFilterOptions({ aVerifier: 4, verifie: 8 });

    expect(options.map((option) => [option.value, option.label])).toEqual([
      ['', 'Tous les statuts'],
      ['a_verifier', 'À vérifier (4)'],
      ['verifie', 'Vérifié (8)'],
    ]);
  });

  it('should explain an empty table', () => {
    expect(getEmptyTableMessage(false, true)).toBe(
      'Impossible de charger les demandes de vérification.',
    );
    expect(getEmptyTableMessage(true, false)).toBe('Chargement des demandes…');
    expect(getEmptyTableMessage(false, false)).toBe(
      'Aucune demande ne correspond à ce filtre.',
    );
  });
});
