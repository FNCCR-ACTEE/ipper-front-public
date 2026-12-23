import { TypeEnergie } from '@domains/pdls/models/pdl-type-energie.model';
import { PointDeLivraison } from '@domains/pdls/models/pdls.model';
import { TYPE_DISTRIBUTION } from '@domains/pdls/models/pdl-type-distribution.model';
import { SiteHistoryPdlContext } from './site-history.models';
import {
  formatPdlAttachmentHistoryValues,
  formatSiteHistoryValues,
  getSiteHistoryDisplayEntityName,
  getSiteHistoryFieldChanges,
  getSiteHistoryFieldLabel,
  getSiteHistoryValueChanges,
  hasMeaningfulSiteHistoryValues,
  isPdlAttachmentHistoryValues,
  isSiteHistoryCreation,
} from './site-history.utils';
import { SiteHistoryActivity } from './site-history.models';

const mockTypeEnergies: TypeEnergie[] = [
  {
    id: '1',
    category: 'electricite',
    canBeCommunicating: true,
    withPdlNumberVerification: true,
    code: 'electricite',
    label: 'Électricité',
    typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
    iconName: 'electricty',
    units: [],
    defaultUnit: 'kwh',
  },
  {
    id: '2',
    category: 'gaz_reseau',
    canBeCommunicating: true,
    withPdlNumberVerification: true,
    code: 'gaz_naturel',
    label: 'Gaz naturel',
    typeReseau: TYPE_DISTRIBUTION.RESEAU_DE_DISTRIBUTION,
    iconName: 'gaz-natural',
    units: [],
    defaultUnit: 'kwh',
  },
];

const mockPdl: PointDeLivraison = {
  id: 'pdl-1',
  opId: 'op-1',
  typeEnergie: 'electricite',
  customIdentifier: null,
  lastDataUpdate: null,
  position: null,
  description: '',
  contrat: {
    identifiant: null,
    fournisseur: null,
    dateDebut: null,
    dateFin: null,
    puissanceSouscrite: null,
    optionTarifaire: null,
    tarif: null,
    prestataireReseau: null,
    sousStationAssociee: null,
    consommationAnnuelleReference: null,
    profilConsommation: null,
  },
  distribution: { items: [] },
  unit: 'kwh',
  pdlIdentifier: 'PRM123456789',
  marqueModele: null,
  dateMiseEnService: null,
  volumeDeStockage: null,
  estCommunicant: false,
  distributeur: null,
  mandatStatus: 'not_applicable',
  typeRattachement: 'sites_batiments',
  armoire: null,
};

const mockPdlContext: SiteHistoryPdlContext = {
  pdlsById: { 'pdl-1': mockPdl },
  typeEnergies: mockTypeEnergies,
};

function createActivity(
  overrides: Partial<SiteHistoryActivity> = {},
): SiteHistoryActivity {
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

describe('site-history.utils', () => {
  describe('getSiteHistoryFieldLabel', () => {
    it('should map pdl attachment description to Point de livraison', () => {
      const activity = createActivity({
        description: 'Rattachement du point de livraison',
        newValues: {
          pdlId: 'pdl-1',
          pdlIdentifier: 'PRM123',
        },
      });

      expect(getSiteHistoryFieldLabel(activity)).toBe('Point de livraison');
    });

    it('should map site name change from values keys', () => {
      const activity = createActivity({
        description: 'Modification du site',
        oldValues: { nom: 'Ancien nom' },
        newValues: { nom: 'Nouveau nom' },
      });

      expect(getSiteHistoryFieldLabel(activity)).toBe('Nom du site');
    });

    it('should map batiment name change from values keys', () => {
      const activity = createActivity({
        entityType: 'batiment',
        entityName: 'Bâtiment A',
        description: 'Modification du bâtiment',
        oldValues: { nom: 'Ancien nom' },
        newValues: { nom: 'Nouveau nom' },
      });

      expect(getSiteHistoryFieldLabel(activity)).toBe('Nom du bâtiment');
    });

    it('should map batiment surfacePlancher change from values keys', () => {
      const activity = createActivity({
        entityType: 'batiment',
        entityName: 'Bâtiment 55',
        description: "Modification du bâtiment 'Bâtiment 55'",
        oldValues: { surfacePlancher: 1000 },
        newValues: { surfacePlancher: 100 },
      });

      expect(getSiteHistoryFieldLabel(activity)).toBe('Surface plancher');
    });

    it('should map usage change from values keys', () => {
      const activity = createActivity({
        description: 'Modification du site',
        oldValues: { usagePrincipal: 'mairie' },
        newValues: { usagePrincipal: 'ecole' },
      });

      expect(getSiteHistoryFieldLabel(activity)).toBe('Usage');
    });

    it('should fallback to description when field cannot be inferred', () => {
      const activity = createActivity({
        description: 'Import de sites',
      });

      expect(getSiteHistoryFieldLabel(activity)).toBe('Import de sites');
    });

    it('should map pdl detachment description with identifier to Point de livraison', () => {
      const activity = createActivity({
        action: 'UNLINK',
        entityType: 'pdl',
        description:
          "Détachement du point de livraison '83608004754037' du site 'Centre de vacances'",
        newValues: {
          pdlId: 'pdl-1',
          pdlIdentifier: '83608004754037',
        },
      });

      expect(getSiteHistoryFieldLabel(activity)).toBe('Point de livraison');
    });

    it('should not use generic site modification description as field label', () => {
      const activity = createActivity({
        description: "Modification du site 'Centre de vacances'",
        oldValues: { nom: 'Ancien nom' },
        newValues: { nom: 'Centre de vacances' },
      });

      expect(getSiteHistoryFieldLabel(activity)).toBe('Nom du site');
    });
  });

  describe('getSiteHistoryDisplayEntityName', () => {
    it('should display the site name for site activities', () => {
      const activity = createActivity({ entityType: 'site' });

      expect(getSiteHistoryDisplayEntityName(activity, 'Mon site')).toBe('Mon site');
    });

    it('should display the batiment name for batiment activities', () => {
      const activity = createActivity({
        entityType: 'batiment',
        entityName: 'Bâtiment principal',
      });

      expect(getSiteHistoryDisplayEntityName(activity, 'Mon site')).toBe(
        'Bâtiment principal',
      );
    });
  });

  describe('isPdlAttachmentHistoryValues', () => {
    it('should return false for null or undefined values', () => {
      expect(isPdlAttachmentHistoryValues(null)).toBe(false);
      expect(isPdlAttachmentHistoryValues(undefined)).toBe(false);
    });

    it('should return true when values contain pdlId', () => {
      expect(isPdlAttachmentHistoryValues({ pdlId: 'pdl-1' })).toBe(true);
    });

    it('should return true when values contain pdlIdentifier', () => {
      expect(isPdlAttachmentHistoryValues({ pdlIdentifier: 'PRM123' })).toBe(true);
    });

    it('should return true when values contain pdl_id', () => {
      expect(isPdlAttachmentHistoryValues({ pdl_id: 'pdl-1' })).toBe(true);
    });

    it('should return false for unrelated values', () => {
      expect(isPdlAttachmentHistoryValues({ name: 'Site A' })).toBe(false);
    });
  });

  describe('formatPdlAttachmentHistoryValues', () => {
    it('should display energy type label and pdl identifier instead of pdlId', () => {
      const result = formatPdlAttachmentHistoryValues(
        {
          pdlId: 'pdl-1',
          pdlIdentifier: 'PRM123456789',
        },
        mockPdlContext,
      );

      expect(result).toBe('Électricité, PRM123456789');
    });

    it('should fallback to pdl identifier when pdl is not found', () => {
      const result = formatPdlAttachmentHistoryValues(
        {
          pdlId: 'unknown-pdl',
          pdlIdentifier: 'PRM999',
        },
        mockPdlContext,
      );

      expect(result).toBe('PRM999');
    });

    it('should use pdl identifier from domain when only pdlId is provided', () => {
      const result = formatPdlAttachmentHistoryValues({ pdlId: 'pdl-1' }, mockPdlContext);

      expect(result).toBe('Électricité, PRM123456789');
    });

    it('should support snake_case pdl_id keys from API newValues', () => {
      const result = formatPdlAttachmentHistoryValues(
        { pdl_id: 'pdl-1' },
        mockPdlContext,
      );

      expect(result).toBe('Électricité, PRM123456789');
    });
  });

  describe('hasMeaningfulSiteHistoryValues', () => {
    it('should return false for null or empty values', () => {
      expect(hasMeaningfulSiteHistoryValues(undefined)).toBe(false);
      expect(hasMeaningfulSiteHistoryValues({ surfacePlancher: null })).toBe(false);
      expect(hasMeaningfulSiteHistoryValues({ surfacePlancher: '' })).toBe(false);
    });

    it('should return true when at least one value is meaningful', () => {
      expect(hasMeaningfulSiteHistoryValues({ surfacePlancher: 250 })).toBe(true);
    });
  });

  describe('getSiteHistoryValueChanges', () => {
    it('should display pdl unlink as a removal', () => {
      const activity = createActivity({
        action: 'UNLINK',
        entityType: 'pdl',
        description:
          "Détachement du point de livraison '83608004754037' du site 'Centre de vacances'",
        oldValues: undefined,
        newValues: {
          pdl_id: 'pdl-1',
          pdl_identifier: '83608004754037',
        },
      });

      expect(getSiteHistoryValueChanges(activity, mockPdlContext)).toEqual({
        removed: 'Électricité, 83608004754037',
        added: null,
      });
    });

    it('should display pdl link as an addition', () => {
      const activity = createActivity({
        action: 'LINK',
        description: 'Rattachement du point de livraison',
        newValues: {
          pdl_id: 'pdl-1',
          pdl_identifier: 'PRM123456789',
        },
      });

      expect(getSiteHistoryValueChanges(activity, mockPdlContext)).toEqual({
        removed: null,
        added: 'Électricité, PRM123456789',
      });
    });

    it('should hide removed badge when old values are empty on update', () => {
      const activity = createActivity({
        description: "Modification du bâtiment 'Bâtiment 1'",
        oldValues: { surfacePlancher: null },
        newValues: { surfacePlancher: 3000 },
      });

      expect(getSiteHistoryValueChanges(activity)).toEqual({
        removed: null,
        added: '3\u202f000 m²',
      });
    });

    it('should format surface plancher values with m² unit', () => {
      const activity = createActivity({
        entityType: 'batiment',
        description: "Modification du bâtiment 'Bâtiment 1'",
        oldValues: { surfacePlancher: 100 },
        newValues: { surfacePlancher: 200 },
      });

      expect(getSiteHistoryValueChanges(activity)).toEqual({
        removed: '100 m²',
        added: '200 m²',
      });
    });
  });

  describe('getSiteHistoryFieldChanges', () => {
    it('should split simultaneous multi-field updates into separate field rows', () => {
      const activity = createActivity({
        description: 'Modification du site',
        oldValues: {
          nom: 'Dojo HAMIDOUCHE',
          usagePrincipal: 'equipement_loisirs',
        },
        newValues: {
          nom: 'Dojo HAMIDOUC',
          usagePrincipal: 'equipement_culturel',
        },
      });

      expect(getSiteHistoryFieldChanges(activity)).toEqual([
        {
          key: 'nom',
          label: 'Nom du site',
          removed: 'Dojo HAMIDOUCHE',
          added: 'Dojo HAMIDOUC',
        },
        {
          key: 'usagePrincipal',
          label: 'Usage',
          removed: 'equipement_loisirs',
          added: 'equipement_culturel',
        },
      ]);
    });

    it('should keep pdl attachment as a single field row', () => {
      const activity = createActivity({
        action: 'LINK',
        description: 'Rattachement du point de livraison',
        newValues: {
          pdl_id: 'pdl-1',
          pdl_identifier: 'PRM123456789',
        },
      });

      expect(getSiteHistoryFieldChanges(activity, mockPdlContext)).toEqual([
        {
          key: '',
          label: 'Point de livraison',
          removed: null,
          added: 'Électricité, PRM123456789',
        },
      ]);
    });

    it('should display only added value when a field is newly set in a multi-field batch', () => {
      const activity = createActivity({
        entityType: 'batiment',
        entityName: 'Salles de classes',
        description: "Modification du bâtiment 'Salles de classes'",
        oldValues: {
          usage: 'alimentation_eau',
          anneeConstruction: 1848,
          sirenOccupant: null,
        },
        newValues: {
          usage: 'autre_etablissement_scolaire',
          anneeConstruction: 1849,
          sirenOccupant: '219200466',
        },
      });

      expect(getSiteHistoryFieldChanges(activity)).toEqual([
        {
          key: 'usage',
          label: 'Usage',
          removed: 'alimentation_eau',
          added: 'autre_etablissement_scolaire',
        },
        {
          key: 'anneeConstruction',
          label: 'Année de construction',
          removed: '1848',
          added: '1849',
        },
        {
          key: 'sirenOccupant',
          label: 'SIREN occupant',
          removed: null,
          added: '219200466',
        },
      ]);
    });

    it('should return a single row for single-field updates', () => {
      const activity = createActivity({
        description: 'Modification du site',
        oldValues: { usagePrincipal: 'mairie' },
        newValues: { usagePrincipal: 'ecole' },
      });

      expect(getSiteHistoryFieldChanges(activity)).toEqual([
        {
          key: 'usagePrincipal',
          label: 'Usage',
          removed: 'mairie',
          added: 'ecole',
        },
      ]);
    });

    it('should map hpe field keys to user-facing labels', () => {
      const activity = createActivity({
        entityType: 'batiment',
        entityName: 'Bâtiment Verifie AA',
        description: "Modification du bâtiment 'Bâtiment Verifie AA'",
        oldValues: {
          niveauHpe: 'en_cours',
        },
        newValues: {
          niveauHpe: 'atteint',
          dateAtteinteHpe: '2026-06-13',
          referenceAudit: '454',
          dateRealisationAudit: '2026-06-03',
          dateEnvisageeAtteinteHpe: '2026-06-06',
        },
      });

      expect(getSiteHistoryFieldChanges(activity)).toEqual([
        {
          key: 'niveauHpe',
          label: 'Performance énergétique',
          removed: 'en_cours',
          added: 'atteint',
        },
        {
          key: 'dateAtteinteHpe',
          label: 'Date à laquelle le bâtiment a été performant',
          removed: null,
          added: '2026-06-13',
        },
        {
          key: 'referenceAudit',
          label: "Référence de l'audit",
          removed: null,
          added: '454',
        },
        {
          key: 'dateRealisationAudit',
          label: "Date de réalisation de l'audit",
          removed: null,
          added: '2026-06-03',
        },
        {
          key: 'dateEnvisageeAtteinteHpe',
          label: "Date prévue d'amélioration de performance",
          removed: null,
          added: '2026-06-06',
        },
      ]);
    });
  });

  describe('site creation activity from API', () => {
    const createSiteActivity = createActivity({
      id: 'b5514fa7-715d-47ec-9b34-cd48dbe562c5',
      action: 'CREATE',
      entityType: 'site',
      entityId: 'a14f9565-031c-4474-b7ee-fb4337f2f527',
      description: "Création du site 'Site de test Houssem '",
      oldValues: null as unknown as undefined,
      newValues: {
        nom: 'Site de test Houssem ',
        opId: '219400801',
        idBdnb: null,
        estVerifie: false,
        parcelles: [
          '79191000EN0076',
          '79191000EN0927',
          '79191000EN0047',
          '79191000EN0049',
          '79191000EN1031',
          '79191000EN1059',
          '79191000EN1056',
        ],
        niveauHpe: 'non_renseigne',
        estIncomplet: true,
        surfaceTotale: null,
        usagePrincipal: 'alimentation_eau',
        estNonLocalise: false,
        parcellesImport: null,
        codePostalImport: null,
        nomCommuneImport: null,
        surfacesManquantes: 6,
        adresseLabelImport: null,
        adressePrincipaleId: '79191_3264_00040',
      },
      entityName: 'Site de test Houssem ',
      parentEntityType: undefined,
      parentEntityId: undefined,
      parentEntityName: undefined,
      createdAt: '2026-06-17T09:24:12.400424Z',
    });

    it('should not throw when oldValues is null on site creation', () => {
      expect(() => getSiteHistoryFieldChanges(createSiteActivity)).not.toThrow();
    });

    it('should not treat site creation with entityName as import creation row', () => {
      expect(isSiteHistoryCreation(createSiteActivity)).toBe(false);
    });

    it('should treat import site creation as creation row', () => {
      const importActivity = createActivity({
        ...createSiteActivity,
        userName: undefined,
        description: 'Import de sites',
      });

      expect(isSiteHistoryCreation(importActivity)).toBe(true);
    });

    it('should expose field changes for site creation', () => {
      const changes = getSiteHistoryFieldChanges(createSiteActivity);
      expect(changes.length).toBeGreaterThan(0);
      expect(changes.some((c) => c.label === 'Nom du site' && c.added)).toBe(true);
    });

    it('should expose field changes when entityName is null', () => {
      const activity = createActivity({
        ...createSiteActivity,
        entityName: null as unknown as undefined,
      });

      const changes = getSiteHistoryFieldChanges(activity);
      expect(changes.length).toBeGreaterThan(0);
      expect(changes.some((c) => c.added)).toBe(true);
    });

    it('should expose field changes when newValues is missing', () => {
      const activity = createActivity({
        ...createSiteActivity,
        newValues: undefined,
      });

      const changes = getSiteHistoryFieldChanges(activity);
      expect(changes.length).toBeGreaterThan(0);
      expect(changes[0].label).toContain('Création du site');
    });

    it('should show creation field changes when entityName is missing', () => {
      const activityWithoutEntityName = createActivity({
        ...createSiteActivity,
        entityName: undefined,
      });

      expect(isSiteHistoryCreation(activityWithoutEntityName)).toBe(false);

      const changes = getSiteHistoryFieldChanges(activityWithoutEntityName);
      expect(
        changes.some((change) => change.label === 'Nom du site' && change.added),
      ).toBe(true);
    });
  });

  describe('formatSiteHistoryValues', () => {
    it('should format pdl attachment values when context is provided', () => {
      const result = formatSiteHistoryValues(
        {
          pdlId: 'pdl-1',
          pdlIdentifier: 'PRM123456789',
        },
        mockPdlContext,
      );

      expect(result).toBe('Électricité, PRM123456789');
    });

    it('should keep default formatting for non-pdl values', () => {
      const result = formatSiteHistoryValues({ label: 'Ma valeur' });

      expect(result).toBe('Ma valeur');
    });

    it('should not format pdl attachment values without context', () => {
      const result = formatSiteHistoryValues({
        pdlId: 'pdl-1',
        pdlIdentifier: 'PRM123456789',
      });

      expect(result).toBe('pdl-1, PRM123456789');
    });
  });

  describe('getSiteHistoryFieldChanges for consentement', () => {
    it('should format provider/status and hide *_by_id fields on grant', () => {
      const activity = createActivity({
        action: 'CREATE',
        entityType: 'consentement_collecte',
        entityName: 'Enedis — Mairie de Lyon',
        newValues: {
          status: 'active',
          provider: 'enedis',
          grantedById: 'user-uuid',
        },
      });

      const changes = getSiteHistoryFieldChanges(activity);

      expect(changes).toEqual([
        { key: 'status', label: 'Statut', removed: null, added: 'Actif' },
        { key: 'provider', label: 'Distributeur', removed: null, added: 'Enedis' },
      ]);
      expect(changes.some((change) => /(_by_id|ById)$/.test(change.key))).toBe(false);
    });

    it('should format the status transition and hide *_by_id fields on revoke', () => {
      const activity = createActivity({
        action: 'UPDATE',
        entityType: 'consentement_collecte',
        entityName: 'Enedis — Mairie de Lyon',
        oldValues: {
          status: 'active',
          revokedById: null,
          revokeRequestedById: null,
        },
        newValues: {
          status: 'revoked',
          revokedById: 'user-uuid',
          revokeRequestedById: 'user-uuid',
        },
      });

      const changes = getSiteHistoryFieldChanges(activity);

      expect(changes).toEqual([
        { key: 'status', label: 'Statut', removed: 'Actif', added: 'Révoqué' },
      ]);
    });
  });
});
