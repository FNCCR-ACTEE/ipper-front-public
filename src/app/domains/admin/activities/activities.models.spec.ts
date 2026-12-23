import {
  AuditActivity,
  getActivityEntityTypeLabel,
  resolveActivityActionConfig,
} from './activities.models';

function createActivity(overrides: Partial<AuditActivity> = {}): AuditActivity {
  return {
    id: 'activity-1',
    userId: 'user-1',
    userName: 'Jean Dupont',
    action: 'UPDATE',
    entityType: 'site',
    entityId: 'site-1',
    description: 'Modification du site',
    createdAt: '2026-06-08T10:00:00.000Z',
    ...overrides,
  };
}

describe('activities.models', () => {
  describe('resolveActivityActionConfig', () => {
    it('should return the dedicated label when a consent is granted', () => {
      const config = resolveActivityActionConfig(
        createActivity({ action: 'CREATE', entityType: 'consentement_collecte' }),
      );

      expect(config.label).toBe('Consentement accordé');
      expect(config.badgeColor).toBe('success');
    });

    it('should return the dedicated label when a consent is revoked', () => {
      const config = resolveActivityActionConfig(
        createActivity({ action: 'UPDATE', entityType: 'consentement_collecte' }),
      );

      expect(config.label).toBe('Consentement révoqué');
      expect(config.badgeColor).toBe('error');
    });

    it('should keep the generic action config for other entities', () => {
      const config = resolveActivityActionConfig(
        createActivity({ action: 'CREATE', entityType: 'site' }),
      );

      expect(config.label).toBe('Création');
    });
  });

  describe('getActivityEntityTypeLabel', () => {
    it('should map the consent entity type to a readable label', () => {
      expect(getActivityEntityTypeLabel('consentement_collecte')).toBe(
        'ID du consentement',
      );
    });

    it('should fall back to uppercase for unknown entity types', () => {
      expect(getActivityEntityTypeLabel('site')).toBe('SITE');
    });
  });
});
