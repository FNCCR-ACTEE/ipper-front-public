import { privateDemandesAccesFixture } from '@domains/admin/demandes-acces/demandes-acces.fixture';
import { ModulePermissions } from '@domains/authentication/authentication.models';
import {
  getDefaultDemandeRole,
  isDemandeAlreadyProcessedOrUndefined,
  ProcessedDemandeAcces,
  sortByDateTraitementDesc,
  toDemandeRattachementView,
  toDemandeTraiteeView,
} from './demande-acces-detail.utils';

const [demande] = privateDemandesAccesFixture.items;

const matrix = {
  roles: {
    editor: { sitesBatiments: ['read', 'write'] },
    reader: { sitesBatiments: ['read'] },
  } as unknown as Record<string, ModulePermissions>,
  modules: ['sitesBatiments' as const],
};

describe('demande-acces-detail.utils', () => {
  describe('getDefaultDemandeRole', () => {
    it('should keep the role requested by the user', () => {
      expect(getDefaultDemandeRole({ ...demande, role: 'reader' })).toBe('reader');
    });

    it('should fall back to editor when no role was requested', () => {
      expect(getDefaultDemandeRole({ ...demande, role: null })).toBe('editor');
    });
  });

  describe('isDemandeAlreadyProcessedOrUndefined', () => {
    const [pending, , , refused, accepted] = privateDemandesAccesFixture.items;

    it('should consider a pending demande as not processed yet', () => {
      expect(isDemandeAlreadyProcessedOrUndefined(pending)).toBe(false);
    });

    it('should consider an accepted or refused demande as already processed', () => {
      expect(isDemandeAlreadyProcessedOrUndefined(accepted)).toBe(true);
      expect(isDemandeAlreadyProcessedOrUndefined(refused)).toBe(true);
    });

    it('should consider a demande that cannot be found as undefined', () => {
      expect(isDemandeAlreadyProcessedOrUndefined(undefined)).toBe(true);
    });
  });

  describe('toDemandeRattachementView', () => {
    it('should map the demande and format its date', () => {
      expect(toDemandeRattachementView(demande, 'editor', matrix)).toEqual({
        id: 'priv-1',
        dateDemandeLabel: '22/08/2026',
        collectivite: demande.collectivite,
        siren: demande.siren,
        responsablePrenom: 'Marie',
        responsableNom: 'Martin',
        responsableEmail: 'marie.martin@toulouse-metropole.fr',
        contexteMission: 'Audit énergétique',
        selectedRole: 'editor',
        permissionRows: [
          {
            moduleLabel: 'Sites et bâtiments',
            canView: true,
            canEdit: true,
            canDelete: false,
          },
        ],
      });
    });

    it('should compute the permissions of the selected role', () => {
      expect(toDemandeRattachementView(demande, 'reader', matrix).permissionRows).toEqual(
        [
          {
            moduleLabel: 'Sites et bâtiments',
            canView: true,
            canEdit: false,
            canDelete: false,
          },
        ],
      );
    });
  });

  describe('toDemandeTraiteeView', () => {
    const [, , , refused, accepted] =
      privateDemandesAccesFixture.items as ProcessedDemandeAcces[];

    it('should map an accepted demande with the role granted and its permissions', () => {
      expect(toDemandeTraiteeView(accepted, matrix)).toEqual({
        id: 'priv-5',
        statut: 'accepted',
        dateTraitementLabel: '12/09/2026',
        dateDemandeLabel: '10/09/2026',
        collectivite: 'RÉGION BRETAGNE',
        siren: '234400034',
        responsablePrenom: null,
        responsableNom: null,
        responsableEmail: null,
        contexteMission: null,
        role: {
          value: 'reader',
          label: 'Lecteur',
          iconName: 'user',
          badgeColor: 'var(--other-lavender-alpha-60)',
        },
        motifRefus: null,
        permissionRows: [
          {
            moduleLabel: 'Sites et bâtiments',
            canView: true,
            canEdit: false,
            canDelete: false,
          },
        ],
      });
    });

    it('should map a refused demande with its motif and without role', () => {
      const view = toDemandeTraiteeView({ ...refused, role: 'editor' }, matrix);

      expect(view.statut).toBe('refused');
      expect(view.dateTraitementLabel).toBe('05/09/2026');
      expect(view.motifRefus).toBe('Justificatif manquant');
      expect(view.role, 'no role is granted on a refusal').toBeNull();
      expect(view.permissionRows).toEqual([]);
    });

    it('should display a dash while the date of the decision is unknown', () => {
      expect(
        toDemandeTraiteeView({ ...accepted, dateTraitement: null }, matrix)
          .dateTraitementLabel,
      ).toBe('-');
    });
  });

  describe('sortByDateTraitementDesc', () => {
    it('should list the most recent decisions first, undated ones on top', () => {
      const sorted = sortByDateTraitementDesc([
        { id: 'old', dateTraitement: '2026-01-01T00:00:00.000Z' },
        { id: 'undated', dateTraitement: null },
        { id: 'recent', dateTraitement: '2026-09-01T00:00:00.000Z' },
      ]);

      expect(sorted.map(({ id }) => id)).toEqual(['undated', 'recent', 'old']);
    });
  });
});
