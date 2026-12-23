import { API_KEY_LIST_PORTEE, API_KEY_STATUS } from './cles-api.models';
import {
  readApiKeyList,
  readCreatedApiKey,
  readOpPartnerKeyList,
  readPartnerKey,
} from './cles-api.api';

const COMMENTAIRE = "Clé de l'outil Lauréat, contact : ...";

const PARTNERS_KEYS_RESPONSE = {
  items: [
    {
      id: 'e374f3c2-b924-4f39-9db1-53eaed8d7ab1',
      name: 'Lauréat',
      commentaire: COMMENTAIRE,
      keyPrefix: 'ipper_6c8a8a6f',
      usage: 'interne',
      portee: 'tous_les_op',
      scopes: ['sites_batiments:read', 'energies_pdl:read'],
      ops: [],
      status: 'active',
      createdByUserId: 'bbc9f832-851c-41ab-8644-6167c2b64b02',
      createdByName: 'Guillaume Jasson',
      expiresAt: '2027-11-19T00:00:00Z',
      lastUsedAt: '2026-11-19T10:41:57.296657Z',
      createdAt: '2026-11-19T10:41:57.021702Z',
      updatedAt: '2026-11-19T10:41:57.021702Z',
    },
    {
      id: '7c1f3d2a-0b7e-4e3b-9d7a-2f1c5e8b9a10',
      name: 'SIG du syndicat X',
      keyPrefix: 'ipper_1a2b3c4d',
      usage: 'interne',
      portee: 'op_choisis',
      scopes: ['sites_batiments:read'],
      ops: [
        { siren: '219400801', nom: 'Vincennes' },
        { siren: '219200466', nom: 'Malakoff' },
      ],
      status: 'active',
      createdByUserId: 'bbc9f832-851c-41ab-8644-6167c2b64b02',
      createdByName: 'Guillaume Jasson',
      createdAt: '2026-11-19T10:41:57.021702Z',
      updatedAt: '2026-11-19T10:41:57.021702Z',
    },
    {
      id: '3b2a1c0d-9e8f-4a7b-8c6d-5e4f3a2b1c0d',
      name: 'Ancienne clé reporting',
      commentaire: COMMENTAIRE,
      keyPrefix: 'ipper_6c8a8a6f',
      usage: 'interne',
      portee: 'tous_les_op',
      scopes: ['sites_batiments:read', 'energies_pdl:read'],
      ops: [],
      status: 'revoked',
      createdByUserId: 'bbc9f832-851c-41ab-8644-6167c2b64b02',
      createdByName: 'Guillaume Jasson',
      revokedByUserId: 'bbc9f832-851c-41ab-8644-6167c2b64b02',
      revokedAt: '2026-11-19T11:02:00Z',
      lastUsedAt: '2026-11-19T10:41:57.296657Z',
      createdAt: '2026-11-19T10:41:57.021702Z',
      updatedAt: '2026-11-19T10:41:57.021702Z',
    },
  ],
  total: 3,
  nombreActives: 2,
};

describe('GET /partners/keys', () => {
  it("lit l'enveloppe items, total et nombreActives", () => {
    const list = readApiKeyList(PARTNERS_KEYS_RESPONSE);

    expect(list.total).toBe(3);
    expect(list.nombreActives).toBe(2);
    expect(list.items).toEqual([
      {
        id: 'e374f3c2-b924-4f39-9db1-53eaed8d7ab1',
        name: 'Lauréat',
        commentaire: COMMENTAIRE,
        keyPrefix: 'ipper_6c8a8a6f',
        usage: 'interne',
        portee: API_KEY_LIST_PORTEE.TOUS_LES_OP,
        scopes: ['sites_batiments:read', 'energies_pdl:read'],
        ops: [],
        status: API_KEY_STATUS.ACTIVE,
        createdByUserId: 'bbc9f832-851c-41ab-8644-6167c2b64b02',
        createdByName: 'Guillaume Jasson',
        expiresAt: '2027-11-19T00:00:00Z',
        revokedByUserId: null,
        revokedAt: null,
        lastUsedAt: '2026-11-19T10:41:57.296657Z',
        createdAt: '2026-11-19T10:41:57.021702Z',
        updatedAt: '2026-11-19T10:41:57.021702Z',
      },
      {
        id: '7c1f3d2a-0b7e-4e3b-9d7a-2f1c5e8b9a10',
        name: 'SIG du syndicat X',
        commentaire: null,
        keyPrefix: 'ipper_1a2b3c4d',
        usage: 'interne',
        portee: API_KEY_LIST_PORTEE.OP_CHOISIS,
        scopes: ['sites_batiments:read'],
        ops: [
          { siren: '219400801', nom: 'Vincennes' },
          { siren: '219200466', nom: 'Malakoff' },
        ],
        status: API_KEY_STATUS.ACTIVE,
        createdByUserId: 'bbc9f832-851c-41ab-8644-6167c2b64b02',
        createdByName: 'Guillaume Jasson',
        expiresAt: null,
        revokedByUserId: null,
        revokedAt: null,
        lastUsedAt: null,
        createdAt: '2026-11-19T10:41:57.021702Z',
        updatedAt: '2026-11-19T10:41:57.021702Z',
      },
      {
        id: '3b2a1c0d-9e8f-4a7b-8c6d-5e4f3a2b1c0d',
        name: 'Ancienne clé reporting',
        commentaire: COMMENTAIRE,
        keyPrefix: 'ipper_6c8a8a6f',
        usage: 'interne',
        portee: API_KEY_LIST_PORTEE.TOUS_LES_OP,
        scopes: ['sites_batiments:read', 'energies_pdl:read'],
        ops: [],
        status: API_KEY_STATUS.REVOKED,
        createdByUserId: 'bbc9f832-851c-41ab-8644-6167c2b64b02',
        createdByName: 'Guillaume Jasson',
        expiresAt: null,
        revokedByUserId: 'bbc9f832-851c-41ab-8644-6167c2b64b02',
        revokedAt: '2026-11-19T11:02:00Z',
        lastUsedAt: '2026-11-19T10:41:57.296657Z',
        createdAt: '2026-11-19T10:41:57.021702Z',
        updatedAt: '2026-11-19T10:41:57.021702Z',
      },
    ]);
  });

  it("rejette une réponse qui n'est plus une enveloppe", () => {
    expect(() => readApiKeyList([])).toThrow(/GET \/partners\/keys/);
  });
});

describe('POST /partners/keys', () => {
  it('lit le secret dans le champ key', () => {
    expect(
      readCreatedApiKey({
        id: 'e374f3c2-b924-4f39-9db1-53eaed8d7ab1',
        name: 'Lauréat',
        key: 'ipper_live_secret',
      }),
    ).toEqual({
      id: 'e374f3c2-b924-4f39-9db1-53eaed8d7ab1',
      name: 'Lauréat',
      secret: 'ipper_live_secret',
      keyPrefix: null,
      commentaire: null,
      createdAt: null,
      createdByName: null,
      expiresAt: null,
      scopes: [],
    });
  });

  it('conserve le récapitulatif renvoyé avec la clé', () => {
    expect(
      readCreatedApiKey({
        id: 'e374f3c2-b924-4f39-9db1-53eaed8d7ab1',
        name: 'Outil métier',
        key: 'ipper_live_secret',
        keyPrefix: 'ipper_a1b2c3d4',
        commentaire: 'Application de SME',
        createdAt: '2026-11-05T10:00:00.000Z',
        createdByName: 'Alexandra Kostanov',
        expiresAt: '2027-11-05T10:00:00.000Z',
        scopes: ['sites_batiments:read', 'energies_pdl:read'],
      }),
    ).toEqual({
      id: 'e374f3c2-b924-4f39-9db1-53eaed8d7ab1',
      name: 'Outil métier',
      secret: 'ipper_live_secret',
      keyPrefix: 'ipper_a1b2c3d4',
      commentaire: 'Application de SME',
      createdAt: '2026-11-05T10:00:00.000Z',
      createdByName: 'Alexandra Kostanov',
      expiresAt: '2027-11-05T10:00:00.000Z',
      scopes: ['sites_batiments:read', 'energies_pdl:read'],
    });
  });

  it('rejette une réponse sans id ou sans key', () => {
    expect(() => readCreatedApiKey({ id: 'e374f3c2', name: 'Lauréat' })).toThrow(
      /POST \/partners\/keys/,
    );
    expect(() => readCreatedApiKey({ key: 'secret' })).toThrow(/POST \/partners\/keys/);
    expect(() => readCreatedApiKey(null)).toThrow(/POST \/partners\/keys/);
  });
});

describe('GET /partners/keys?ownerOpId=', () => {
  it('aplatit les scopes de l’organisme et les scopes globaux', () => {
    const list = readOpPartnerKeyList(
      [
        {
          id: 'key-1',
          name: 'Outil métier',
          keyPrefix: 'ipper_7f3c91ad',
          scopes: {
            '219400801': ['sites_batiments:read'],
            global: ['energies_pdl:read'],
            '999999999': ['flotte_vehicules:read'],
          },
          status: 'active',
          createdAt: '2026-01-10T12:00:00.000Z',
          updatedAt: '2026-01-10T12:00:00.000Z',
        },
        {
          id: 'key-2',
          name: 'Ancienne',
          keyPrefix: 'ipper_00000000',
          scopes: { '219400801': ['sites_batiments:read'] },
          status: 'revoked',
          createdAt: '2026-01-01T12:00:00.000Z',
          updatedAt: '2026-01-01T12:00:00.000Z',
        },
      ],
      '219400801',
      'GET /partners/keys?ownerOpId=219400801',
    );

    expect(list.total).toBe(2);
    expect(list.nombreActives).toBe(1);
    expect(list.items[0].scopes).toEqual(['sites_batiments:read', 'energies_pdl:read']);
    expect(list.items[1].status).toBe(API_KEY_STATUS.REVOKED);
  });
});

describe('PATCH /partners/keys/{id}', () => {
  it('lit la clé mise à jour', () => {
    const key = readPartnerKey(
      PARTNERS_KEYS_RESPONSE.items[1],
      'PATCH /partners/keys/{id}',
    );

    expect(key.id).toBe('7c1f3d2a-0b7e-4e3b-9d7a-2f1c5e8b9a10');
    expect(key.name).toBe('SIG du syndicat X');
    expect(key.status).toBe(API_KEY_STATUS.ACTIVE);
  });

  it('rejette une réponse sans id', () => {
    expect(() =>
      readPartnerKey({ name: 'Lauréat' }, 'PATCH /partners/keys/{id}'),
    ).toThrow(/PATCH \/partners\/keys/);
  });
});

describe('POST /partners/keys/{id}/revoke', () => {
  it('lit la clé révoquée', () => {
    const key = readPartnerKey(
      PARTNERS_KEYS_RESPONSE.items[2],
      'POST /partners/keys/{id}/revoke',
    );

    expect(key.status).toBe(API_KEY_STATUS.REVOKED);
    expect(key.revokedAt).toBe('2026-11-19T11:02:00Z');
  });
});
