import { API_KEY_DURATION } from '@domains/admin/cles-api/form/create-api-key.model';
import {
  API_KEY_SCOPE,
  API_KEY_STATUS,
  ApiKey,
} from '@domains/admin/cles-api/cles-api.models';
import { EMPTY_CREATE_OP_API_KEY_MODEL } from './create-op-api-key.model';
import { buildOpApiKeyPayload, opApiKeyFormFromKey } from './create-op-api-key.payload';

describe('buildOpApiKeyPayload', () => {
  const now = new Date('2026-01-15T00:00:00.000Z');

  it('rattache les données cochées à l’organisme et omet le commentaire vide', () => {
    const payload = buildOpApiKeyPayload(
      {
        ...EMPTY_CREATE_OP_API_KEY_MODEL,
        name: '  Deepky  ',
        comment: '   ',
        sitesBatiments: true,
        energiesPdl: true,
        duration: API_KEY_DURATION.MONTHS_12,
      },
      '243300316',
      now,
    );

    expect(payload.name).toBe('Deepky');
    expect(payload.ownerOpId).toBe('243300316');
    expect(payload).not.toHaveProperty('portee');
    expect(payload).not.toHaveProperty('opIds');
    expect(payload).not.toHaveProperty('rateLimitPerMin');
    expect(payload.commentaire).toBeUndefined();
    expect(payload.scopes).toEqual([
      API_KEY_SCOPE.SITES_BATIMENTS_READ,
      API_KEY_SCOPE.ENERGIES_PDL_READ,
    ]);
    expect(payload.expiresAt.startsWith('2027-01-15')).toBe(true);
  });

  it('envoie le commentaire lorsqu’il est renseigné', () => {
    const payload = buildOpApiKeyPayload(
      {
        ...EMPTY_CREATE_OP_API_KEY_MODEL,
        name: 'Deepky',
        comment: ' Application de SME ',
        vehicules: true,
        duration: API_KEY_DURATION.MONTHS_3,
      },
      '243300316',
      now,
    );

    expect(payload.commentaire).toBe('Application de SME');
    expect(payload.scopes).toEqual([API_KEY_SCOPE.FLOTTE_VEHICULES_READ]);
    expect(payload.expiresAt.startsWith('2026-04-15')).toBe(true);
  });
});

describe('opApiKeyFormFromKey', () => {
  const now = new Date('2026-12-07T00:00:00.000Z');

  it('reprend le nom, le commentaire, les données et la durée', () => {
    const key = {
      name: 'Deepky',
      commentaire: 'Application de SME',
      scopes: [
        API_KEY_SCOPE.SITES_BATIMENTS_READ,
        API_KEY_SCOPE.ENERGIES_PDL_READ,
        API_KEY_SCOPE.FLOTTE_VEHICULES_READ,
      ],
      expiresAt: '2027-11-05T10:00:00.000Z',
      status: API_KEY_STATUS.ACTIVE,
    } as ApiKey;

    expect(opApiKeyFormFromKey(key, now)).toEqual({
      ...EMPTY_CREATE_OP_API_KEY_MODEL,
      name: 'Deepky',
      comment: 'Application de SME',
      sitesBatiments: true,
      energiesPdl: true,
      vehicules: true,
      duration: API_KEY_DURATION.MONTHS_12,
    });
  });
});
