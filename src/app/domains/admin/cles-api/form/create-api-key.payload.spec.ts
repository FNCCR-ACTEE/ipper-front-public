import {
  API_KEY_LIST_PORTEE,
  API_KEY_SCOPE,
  API_KEY_STATUS,
  ApiKey,
} from '../cles-api.models';
import {
  API_KEY_DURATION,
  API_KEY_PORTEE,
  EMPTY_CREATE_API_KEY_MODEL,
} from './create-api-key.model';
import {
  buildCreateApiKeyPayload,
  buildUpdateApiKeyPayload,
  durationFromExpiry,
  expirationDate,
  formModelFromApiKey,
} from './create-api-key.payload';

const NOW = new Date('2026-11-26T15:00:00.000Z');

describe('création de clé API', () => {
  it('couvre tous les OP, pour 12 mois', () => {
    const payload = buildCreateApiKeyPayload(
      {
        ...EMPTY_CREATE_API_KEY_MODEL,
        name: '  LV2 - Lauréat X  ',
        comment: 'Usage interne',
        portee: API_KEY_PORTEE.ALL,
        sitesBatiments: true,
        statistiques: true,
        duration: API_KEY_DURATION.MONTHS_12,
      },
      { now: NOW, includeComment: true },
    );

    expect(payload).toEqual({
      name: 'LV2 - Lauréat X',
      commentaire: 'Usage interne',
      portee: API_KEY_LIST_PORTEE.TOUS_LES_OP,
      opIds: [],
      expiresAt: '2027-11-26T00:00:00Z',
      rateLimitPerMin: 60,
      scopes: [API_KEY_SCOPE.SITES_BATIMENTS_READ, API_KEY_SCOPE.STATISTIQUES_READ],
    });
  });

  it('limite la clé aux SIREN choisis et retire les portées globales', () => {
    const payload = buildCreateApiKeyPayload(
      {
        ...EMPTY_CREATE_API_KEY_MODEL,
        name: 'Démo partenaire',
        portee: API_KEY_PORTEE.SELECTED,
        organismes: [{ siren: '219400801', nom: 'Ville de Saumur' }],
        sitesBatiments: true,
        energiesPdl: true,
        statistiques: true,
        importSites: true,
        duration: API_KEY_DURATION.NONE,
      },
      { now: NOW, includeComment: false },
    );

    expect(payload.expiresAt).toBeNull();
    expect(payload.commentaire).toBeUndefined();
    expect(payload.portee).toBe(API_KEY_LIST_PORTEE.OP_CHOISIS);
    expect(payload.opIds).toEqual(['219400801']);
    expect(payload.scopes).toEqual([
      API_KEY_SCOPE.SITES_BATIMENTS_READ,
      API_KEY_SCOPE.ENERGIES_PDL_READ,
    ]);
  });

  it('envoie les noms de droits attendus par le back pour les portées globales', () => {
    const payload = buildCreateApiKeyPayload(
      {
        ...EMPTY_CREATE_API_KEY_MODEL,
        name: 'Reporting',
        portee: API_KEY_PORTEE.ALL,
        statistiques: true,
        importSites: true,
      },
      { now: NOW, includeComment: false },
    );

    expect(payload.scopes).toEqual(['stats:read', 'administration:write']);
  });

  it('calcule une échéance sans millisecondes', () => {
    expect(expirationDate(API_KEY_DURATION.MONTHS_3, NOW)).toBe('2027-02-26T00:00:00Z');
    expect(expirationDate(API_KEY_DURATION.NONE, NOW)).toBeNull();
  });

  it('utilise le calendrier UTC et reste sur le dernier jour du mois cible', () => {
    expect(
      expirationDate(API_KEY_DURATION.MONTHS_12, new Date('2026-11-26T23:30:00.000Z')),
    ).toBe('2027-11-26T00:00:00Z');
    expect(
      expirationDate(API_KEY_DURATION.MONTHS_3, new Date('2026-11-30T12:00:00.000Z')),
    ).toBe('2027-02-28T00:00:00Z');
    expect(
      expirationDate(API_KEY_DURATION.MONTHS_3, new Date('2024-01-31T12:00:00.000Z')),
    ).toBe('2024-04-30T00:00:00Z');
  });
});

const EXISTING_KEY: ApiKey = {
  id: '7c1f3d2a-0b7e-4e3b-9d7a-2f1c5e8b9a10',
  name: 'SIG du syndicat X',
  commentaire: 'Nouveau contact : ...',
  keyPrefix: 'ipper_1a2b3c4d',
  usage: 'interne',
  portee: API_KEY_LIST_PORTEE.OP_CHOISIS,
  scopes: ['sites_batiments:read', 'stats:read'],
  ops: [
    { siren: '219400801', nom: 'Vincennes' },
    { siren: '219200466', nom: 'Malakoff' },
  ],
  status: API_KEY_STATUS.ACTIVE,
  createdByUserId: null,
  createdByName: null,
  expiresAt: '2027-01-03T00:00:00Z',
  revokedByUserId: null,
  revokedAt: null,
  lastUsedAt: null,
  createdAt: '2026-11-19T10:41:57.021702Z',
  updatedAt: '2026-11-19T10:41:57.021702Z',
};

describe('modification de clé API', () => {
  it('préremplit le formulaire et retire les portées réservées à tous les OP', () => {
    expect(formModelFromApiKey(EXISTING_KEY, NOW)).toMatchObject({
      name: 'SIG du syndicat X',
      comment: 'Nouveau contact : ...',
      portee: API_KEY_PORTEE.SELECTED,
      organismes: [
        { siren: '219400801', nom: 'Vincennes' },
        { siren: '219200466', nom: 'Malakoff' },
      ],
      sitesBatiments: true,
      statistiques: false,
      duration: API_KEY_DURATION.MONTHS_3,
    });
  });

  it("coche les portées globales d'une clé couvrant tous les OP", () => {
    const model = formModelFromApiKey(
      {
        ...EXISTING_KEY,
        portee: API_KEY_LIST_PORTEE.TOUS_LES_OP,
        scopes: ['stats:read', 'administration:write'],
        ops: [],
      },
      NOW,
    );

    expect(model).toMatchObject({
      portee: API_KEY_PORTEE.ALL,
      statistiques: true,
      importSites: true,
    });
    expect(buildUpdateApiKeyPayload(model, { includeComment: false }).scopes).toEqual([
      'stats:read',
      'administration:write',
    ]);
  });

  it("n'envoie ni échéance ni plafond, et renomme le commentaire", () => {
    const model = formModelFromApiKey(EXISTING_KEY, NOW);
    expect(
      buildUpdateApiKeyPayload(
        { ...model, name: '  Lauréat (renommée)  ' },
        {
          includeComment: true,
        },
      ),
    ).toEqual({
      name: 'Lauréat (renommée)',
      commentaire: 'Nouveau contact : ...',
      portee: API_KEY_LIST_PORTEE.OP_CHOISIS,
      opIds: ['219400801', '219200466'],
      scopes: [API_KEY_SCOPE.SITES_BATIMENTS_READ],
    });
  });

  it("reprend 12 mois quand l'échéance est déjà passée", () => {
    expect(durationFromExpiry('2026-01-01T00:00:00Z', NOW)).toBe(
      API_KEY_DURATION.MONTHS_12,
    );
    expect(durationFromExpiry(null, NOW)).toBe(API_KEY_DURATION.NONE);
  });
});
