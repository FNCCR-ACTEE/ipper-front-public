import { API_KEY_STATUS, ApiKey } from '@domains/admin/cles-api/cles-api.models';
import {
  PERMISSION_MODULE,
  USER_ROLE,
  User,
  UserPermissionsMap,
} from '@domains/authentication/authentication.models';
import {
  canManageRemoteAccess,
  isCollectiviteAdmin,
} from '@domains/team-management/team-management.utils';
import { SortDirection } from '@shared/types/filter-sort.types';
import { ACCES_DISTANTS_COLUMNS } from './acces-distants.model';
import {
  activeKeyRenewNotice,
  createdOpApiKeyRecap,
  isNewApiKey,
  sortOpApiKeys,
  toOpApiKeyRow,
} from './acces-distants.utils';

function key(overrides: Partial<ApiKey> = {}): ApiKey {
  return {
    id: 'key-1',
    name: 'Outil métier',
    commentaire: 'Contact prestataire',
    keyPrefix: 'ipper_7f3c91ad',
    usage: 'collectivite',
    portee: 'op_choisis',
    scopes: ['sites_batiments:read', 'energies_pdl:read'],
    ops: [],
    status: API_KEY_STATUS.ACTIVE,
    createdByUserId: 'user-1',
    createdByName: 'Alexandra Kostanov',
    expiresAt: '2026-06-15T12:00:00.000Z',
    revokedByUserId: null,
    revokedAt: null,
    lastUsedAt: '2026-03-05T12:00:00.000Z',
    createdAt: '2026-01-10T12:00:00.000Z',
    updatedAt: '2026-01-10T12:00:00.000Z',
    ...overrides,
  };
}

describe('isCollectiviteAdmin', () => {
  const admin = {
    roles: [{ opId: 'op-1', role: USER_ROLE.ADMIN, userId: 'u', opDetail: null }],
  } as User;

  it('is true only for the admin of the selected organisation', () => {
    expect(isCollectiviteAdmin(admin, 'op-1')).toBe(true);
    expect(isCollectiviteAdmin(admin, 'op-2')).toBe(false);
    expect(
      isCollectiviteAdmin(
        {
          roles: [{ opId: 'op-1', role: USER_ROLE.USER, userId: 'u', opDetail: null }],
        } as User,
        'op-1',
      ),
    ).toBe(false);
    expect(isCollectiviteAdmin(null, 'op-1')).toBe(false);
  });

  it('reads the connected user roles object keyed by organisation', () => {
    const connected = {
      roles: {
        'op-1': { role: USER_ROLE.ADMIN },
        global: { role: USER_ROLE.USER },
      },
    } as unknown as User;

    expect(isCollectiviteAdmin(connected, 'op-1')).toBe(true);
    expect(isCollectiviteAdmin(connected, 'global')).toBe(false);
  });
});

describe('canManageRemoteAccess', () => {
  const empty = {
    isInherited: false,
    sitesBatiments: [],
    energiesPdl: [],
    eclairagePublic: [],
    flotteVehicules: [],
    gestionEquipe: [],
    gestionMandats: [],
    administration: [],
  };

  it('is true for the organisation admin and for a global IPPER admin', () => {
    const opAdmin: UserPermissionsMap = {
      'op-1': { ...empty, [PERMISSION_MODULE.GESTION_EQUIPE]: ['read'] },
    };
    const ipperAdmin: UserPermissionsMap = {
      global: { ...empty, [PERMISSION_MODULE.GESTION_EQUIPE]: ['read', 'write'] },
    };

    expect(canManageRemoteAccess(opAdmin, 'op-1')).toBe(true);
    expect(canManageRemoteAccess(opAdmin, 'op-2')).toBe(false);
    expect(canManageRemoteAccess(ipperAdmin, 'op-1')).toBe(true);
    expect(canManageRemoteAccess(null, 'op-1')).toBe(false);
  });
});

describe('toOpApiKeyRow', () => {
  it('formats dates, scope badges and actions from the key status', () => {
    const active = toOpApiKeyRow(key());
    expect(active.createdAtLabel).toBe('10/01/2026');
    expect(active.expiresAtLabel).toBe('15/06/2026');
    expect(active.lastUsedLabel).toBe('05/03/2026');
    expect(active.scopeLabels).toEqual(['Sites et bâtiments', 'PDL et consommations']);
    expect(active.scopeSummary).toBe(
      'Sites et bâtiments · Points de livraison et consommations',
    );
    expect(active.canRevoke).toBe(true);
    expect(active.canRenew).toBe(true);
    expect(active.isNew).toBe(false);

    const expired = toOpApiKeyRow(
      key({ status: API_KEY_STATUS.EXPIRED, lastUsedAt: null }),
    );
    expect(expired.lastUsedLabel).toBe('Jamais');
    expect(expired.canRevoke).toBe(false);
    expect(expired.canRenew).toBe(true);

    const revoked = toOpApiKeyRow(key({ status: API_KEY_STATUS.REVOKED }));
    expect(revoked.statusLabel).toBe('Révoquée');
    expect(revoked.canRevoke).toBe(false);
    expect(revoked.canRenew).toBe(false);
  });
});

describe('activeKeyRenewNotice', () => {
  it('rappelle que l’ancienne clé reste active jusqu’à son échéance', () => {
    expect(activeKeyRenewNotice('ipper_a1b2c3d4', '05/11/2027')).toBe(
      'Une nouvelle clé sera créée avec ces réglages, que vous pouvez modifier. L’ancienne clé (ipper_a1b2c3d4) reste active jusqu’au 05/11/2027 pour éviter une coupure : révoquez-la une fois votre outil mis à jour.',
    );
  });
});

describe('isNewApiKey', () => {
  const createdAt = '2026-12-04T08:00:00.000Z';

  it('is true during the first 24 hours', () => {
    const now = new Date('2026-12-05T07:59:59.000Z').getTime();
    expect(isNewApiKey(createdAt, now)).toBe(true);
    expect(toOpApiKeyRow(key({ createdAt }), now).isNew).toBe(true);
  });

  it('is false from 24 hours onward', () => {
    const now = new Date('2026-12-05T08:00:00.000Z').getTime();
    expect(isNewApiKey(createdAt, now)).toBe(false);
    expect(isNewApiKey('pas une date', now)).toBe(false);
  });
});

describe('createdOpApiKeyRecap', () => {
  it('complète le récapitulatif avec le formulaire quand la réponse est minimale', () => {
    const recap = createdOpApiKeyRecap({
      created: {
        id: 'key-1',
        name: 'Outil métier',
        secret: 'ipper_secret',
        keyPrefix: null,
        commentaire: null,
        createdAt: null,
        createdByName: null,
        expiresAt: null,
        scopes: [],
      },
      fallbackScopes: ['sites_batiments:read'],
      fallbackComment: 'Application de SME',
      fallbackExpiresAt: '2027-11-05T10:00:00.000Z',
      fallbackAuthor: 'Alexandra Kostanov',
      createdAt: '2026-11-05T10:00:00.000Z',
    });

    expect(recap.scopeSummary).toBe('Sites et bâtiments');
    expect(recap.accessibleData).toBe('Sites et bâtiments');
    expect(recap.commentaire).toBe('Application de SME');
    expect(recap.createdByName).toBe('Alexandra Kostanov');
    expect(recap.createdAtLabel).toBe('05/11/2026');
    expect(recap.expiresAtLabel).toBe('05/11/2027');
    expect(recap.lastUsedLabel).toBe('Jamais');
  });
});

describe('sortOpApiKeys', () => {
  it('lists the most recent keys first by default', () => {
    const rows = sortOpApiKeys(
      [
        key({ id: 'older', createdAt: '2025-01-01T12:00:00.000Z' }),
        key({ id: 'newer', createdAt: '2026-05-01T12:00:00.000Z' }),
      ],
      [
        {
          id: 'simple',
          category: ACCES_DISTANTS_COLUMNS.createdAt,
          direction: SortDirection.DESC,
          order: 0,
        },
      ],
    );

    expect(rows.map((row) => row.id)).toEqual(['newer', 'older']);
  });
});
