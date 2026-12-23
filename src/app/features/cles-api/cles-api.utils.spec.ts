import { formatShortDate } from '@shared/tools/tools';
import { SortDirection } from '@shared/types/filter-sort.types';
import {
  API_KEY_LIST_PORTEE,
  API_KEY_STATUS,
  ApiKey,
} from '@domains/admin/cles-api/cles-api.models';
import { CLES_API_COLUMNS } from './cles-api.model';
import {
  accessibleDataLabel,
  formatExpiry,
  ownerLabel,
  porteeLabel,
  selectApiKeyRows,
  toApiKeyRow,
} from './cles-api.utils';

const NOW = new Date('2026-11-13T12:00:00.000Z');

describe('clés API — présentation', () => {
  it('affiche tous les OP, ou le premier nom suivi du nombre restant', () => {
    expect(porteeLabel(API_KEY_LIST_PORTEE.TOUS_LES_OP, [])).toBe('Tous les OP');
    expect(
      porteeLabel(API_KEY_LIST_PORTEE.OP_CHOISIS, [
        { siren: '219400801', nom: 'Vincennes' },
      ]),
    ).toBe('Vincennes');
    expect(
      porteeLabel(API_KEY_LIST_PORTEE.OP_CHOISIS, [
        { siren: '219400801', nom: 'Vincennes' },
        { siren: '219200466', nom: 'Malakoff' },
        { siren: ' ', nom: ' ' },
      ]),
    ).toBe('Vincennes +1');
    expect(
      porteeLabel(API_KEY_LIST_PORTEE.OP_CHOISIS, [{ siren: '219400801', nom: '' }]),
    ).toBe('219400801');
    expect(porteeLabel(API_KEY_LIST_PORTEE.OP_CHOISIS, [])).toBe('—');
  });

  it('dédoublonne les données accessibles', () => {
    expect(
      accessibleDataLabel([
        'sites_batiments:read',
        'energies_pdl:read',
        'sites_batiments:read',
        'stats:read',
      ]),
    ).toBe('Sites et bâtiments, Points de livraison et consommations, Statistiques');
    expect(accessibleDataLabel([])).toBe('—');
  });

  it('affiche les organismes choisis et les droits renvoyés à plat', () => {
    expect(
      toApiKeyRow(
        key({
          status: API_KEY_STATUS.ACTIVE,
          portee: API_KEY_LIST_PORTEE.OP_CHOISIS,
          scopes: ['sites_batiments:read'],
          ops: [
            { siren: '219400801', nom: 'Vincennes' },
            { siren: '219200466', nom: 'Malakoff' },
          ],
          expiresAt: null,
        }),
        NOW,
      ),
    ).toMatchObject({
      portee: 'Vincennes +1',
      donneesAccessibles: 'Sites et bâtiments',
      expiry: { label: 'Sans expiration', warning: true },
      lastCallLabel: 'Jamais',
    });
  });

  it('signale une clé sans expiration et une échéance à 30 jours ou moins', () => {
    expect(formatExpiry(null, NOW)).toEqual({
      label: 'Sans expiration',
      warning: true,
    });

    const soon = '2026-11-20T12:00:00.000Z';
    expect(formatExpiry(soon, NOW)).toEqual({
      label: `${formatShortDate(soon)} (7 j)`,
      warning: true,
    });

    const limit = '2026-12-13T12:00:00.000Z';
    expect(formatExpiry(limit, NOW).warning).toBe(true);

    const later = '2026-12-14T12:00:00.000Z';
    expect(formatExpiry(later, NOW)).toEqual({
      label: formatShortDate(later),
      warning: false,
    });

    const past = '2026-10-08T12:00:00.000Z';
    expect(formatExpiry(past, NOW).warning).toBe(false);
  });

  it('propose les actions selon le statut', () => {
    expect(
      toApiKeyRow(
        key({ status: API_KEY_STATUS.ACTIVE, commentaire: 'Usage interne' }),
        NOW,
      ),
    ).toMatchObject({
      statusLabel: 'Active',
      commentaire: 'Usage interne',
      canEdit: true,
      canRenew: true,
      canRevoke: true,
      lastCallLabel: 'Jamais',
    });
    expect(toApiKeyRow(key({ status: API_KEY_STATUS.EXPIRED }), NOW)).toMatchObject({
      statusLabel: 'Expirée',
      canEdit: false,
      canRenew: true,
      canRevoke: false,
    });
    expect(toApiKeyRow(key({ status: API_KEY_STATUS.REVOKED }), NOW)).toMatchObject({
      statusLabel: 'Révoquée',
      canEdit: false,
      canRenew: false,
      canRevoke: false,
    });
  });

  it('affiche l’organisme propriétaire d’une clé de collectivité', () => {
    expect(ownerLabel([])).toBe('—');
    expect(
      ownerLabel([
        { siren: '214901925', nom: 'Ville de Saumur' },
        { siren: '200071678', nom: 'Saumur Agglomération' },
      ]),
    ).toBe('Ville de Saumur');
    expect(ownerLabel([{ siren: '214901925', nom: ' ' }])).toBe('214901925');
  });

  it('ne propose que la révocation pour une clé de collectivité active', () => {
    expect(
      toApiKeyRow(
        key({
          status: API_KEY_STATUS.ACTIVE,
          usage: 'collectivite',
          ops: [{ siren: '214901925', nom: 'Ville de Saumur' }],
        }),
        NOW,
        { editable: false },
      ),
    ).toMatchObject({
      organisme: 'Ville de Saumur',
      canEdit: false,
      canRenew: false,
      canRevoke: true,
    });
    expect(
      toApiKeyRow(key({ status: API_KEY_STATUS.REVOKED }), NOW, { editable: false }),
    ).toMatchObject({
      canEdit: false,
      canRenew: false,
      canRevoke: false,
    });
  });

  it('recherche une clé de collectivité par nom, préfixe ou organisme', () => {
    const keys = [
      key({
        id: '1',
        name: 'Portail énergie',
        keyPrefix: 'ipper_sau',
        status: API_KEY_STATUS.ACTIVE,
        ops: [{ siren: '214901925', nom: 'Ville de Saumur' }],
      }),
      key({
        id: '2',
        name: 'Open data',
        keyPrefix: 'ipper_mal',
        status: API_KEY_STATUS.ACTIVE,
        ops: [{ siren: '219200466', nom: 'Malakoff' }],
      }),
    ];

    expect(
      selectApiKeyRows(keys, 'saumur', false, [], NOW, { matchOrganisme: true }).map(
        (row) => row.id,
      ),
    ).toEqual(['1']);
    expect(
      selectApiKeyRows(keys, '219200466', false, [], NOW, { matchOrganisme: true }).map(
        (row) => row.id,
      ),
    ).toEqual(['2']);
    expect(selectApiKeyRows(keys, 'saumur', false, [], NOW).map((row) => row.id)).toEqual(
      [],
    );
  });

  it('filtre sur le nom ou le préfixe, puis les clés actives, puis le tri', () => {
    const keys = [
      key({
        id: '1',
        name: 'Lauréat',
        keyPrefix: 'ipper_aaa',
        status: API_KEY_STATUS.ACTIVE,
      }),
      key({
        id: '2',
        name: 'Reporting',
        keyPrefix: 'ipper_bbb',
        status: API_KEY_STATUS.EXPIRED,
      }),
      key({
        id: '3',
        name: 'Import',
        keyPrefix: 'ipper_laureat',
        status: API_KEY_STATUS.ACTIVE,
      }),
    ];

    expect(
      selectApiKeyRows(keys, 'laureat', false, [], NOW).map((row) => row.id),
    ).toEqual(['1', '3']);
    expect(selectApiKeyRows(keys, '', true, [], NOW).map((row) => row.id)).toEqual([
      '1',
      '3',
    ]);
    expect(
      selectApiKeyRows(
        keys,
        '',
        false,
        [
          {
            id: 'simple',
            category: CLES_API_COLUMNS.key,
            direction: SortDirection.DESC,
            order: 0,
          },
        ],
        NOW,
      ).map((row) => row.name),
    ).toEqual(['Reporting', 'Lauréat', 'Import']);
  });
});

function key(overrides: Partial<ApiKey> & Pick<ApiKey, 'status'>): ApiKey {
  return {
    id: 'id',
    name: 'Clé',
    commentaire: null,
    keyPrefix: 'ipper_000',
    usage: 'interne',
    portee: API_KEY_LIST_PORTEE.TOUS_LES_OP,
    scopes: ['stats:read'],
    ops: [],
    createdByUserId: null,
    createdByName: null,
    revokedByUserId: null,
    expiresAt: '2027-01-03T12:00:00.000Z',
    revokedAt: null,
    lastUsedAt: null,
    createdAt: '2026-06-02T12:00:00.000Z',
    updatedAt: '2026-06-02T12:00:00.000Z',
    ...overrides,
  };
}
