import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import {
  AdminUser,
  AdminUserRole,
  GLOBAL_ROLE_KEY,
} from '@domains/admin/utilisateurs/utilisateurs.models';
import { UtilisateurStore } from '@domains/admin/utilisateurs/utilisateur.store';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import {
  PERMISSION_ACTION,
  PERMISSION_MODULE,
} from '@domains/authentication/authentication.models';
import {
  applySorts,
  getSortTogglesActive,
  getSortValue,
} from '@shared/tools/filter-sort.utils';
import {
  FilterCategoryType,
  FilterSortConfig,
  SortCondition,
  SortDirection,
} from '@shared/types/filter-sort.types';
import { Tools } from '@shared/tools/tools';
import {
  API_ENTREPRISE_STATUT_DISPLAY,
  USER_ROLE_DISPLAY,
} from '@domains/admin/utilisateurs/utilisateurs.utils';
import {
  OVERFLOW_BADGE_COLOR,
  PENDING_BADGE_COLOR,
  UserTableRow,
} from './admin-utilisateurs.model';

const initialSortingCondition: SortCondition = {
  id: 'simple',
  category: 'Dernier accès',
  direction: SortDirection.DESC,
  order: 0,
};

interface AdminUtilisateursState {
  sorts: SortCondition[];
  filterSortConfig: FilterSortConfig;
  searchQuery: string;
  pendingOnly: boolean;
}

const initialState: AdminUtilisateursState = {
  searchQuery: '',
  pendingOnly: false,
  sorts: [initialSortingCondition],
  filterSortConfig: {
    columns: [
      { label: 'Dernier accès', fieldKey: 'lastLoginAt', type: FilterCategoryType.DATE },
      { label: 'Nom et prénom', fieldKey: 'fullName', type: FilterCategoryType.TEXT },
      {
        label: 'Collectivité.s de rattachement',
        fieldKey: 'primaryOpLabel',
        type: FilterCategoryType.TEXT,
      },
      { label: 'Adresse mail', fieldKey: 'email', type: FilterCategoryType.TEXT },
      { label: 'Rôle.s', fieldKey: 'primaryRoleLabel', type: FilterCategoryType.TEXT },
      {
        label: 'SIREN ProConnect',
        fieldKey: 'proconnectSiren',
        type: FilterCategoryType.TEXT,
      },
      {
        label: 'Privé / Public',
        fieldKey: 'organisationStatusLabel',
        type: FilterCategoryType.TEXT,
      },
      {
        label: 'CGU acceptées',
        fieldKey: 'cguAcceptedAt',
        type: FilterCategoryType.DATE,
      },
      {
        label: 'Connexions',
        fieldKey: 'nombreConnexions',
        type: FilterCategoryType.NUMBER,
      },
    ],
  },
};

export const AdminUtilisateursStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _utilisateurStore: inject(UtilisateurStore),
    _authStore: inject(AuthenticationStore),
  })),
  withComputed((store) => ({
    isLoading: computed(() => store._utilisateurStore.isLoading()),
    canExport: computed(() =>
      store._authStore.hasPermissions(
        PERMISSION_MODULE.ADMINISTRATION,
        PERMISSION_ACTION.READ,
        null,
      ),
    ),
    exportLoading: computed(() => store._utilisateurStore.exportLoading()),
    sortValue: computed(() => getSortValue(store.sorts())),
    sortTogglesActive: computed(() => getSortTogglesActive(store.sorts())),
    _userRows: computed<UserTableRow[]>(() => {
      const users = store._utilisateurStore.entities();
      const sorts = store.sorts();
      const config = store.filterSortConfig();
      const searchQuery = store.searchQuery();
      const pendingOnly = store.pendingOnly();
      const rows = users.map((user) => buildUserRow(user));
      const filteredRows = rows.filter((row) => {
        if (pendingOnly && !row.isPending) {
          return false;
        }
        return (
          Tools.valueIncludesTerm(row.email, searchQuery) ||
          Tools.valueIncludesTerm(row.fullName, searchQuery) ||
          Tools.valueIncludesTerm(
            `${row.primaryOpLabel} ${row.opsOverflowTooltip}`,
            searchQuery,
          ) ||
          Tools.valueIncludesTerm(row.opsSirens, searchQuery) ||
          Tools.valueIncludesTerm(row.proconnectSiren ?? '', searchQuery)
        );
      });
      return applySorts(filteredRows, sorts, config);
    }),
  })),
  withComputed((store) => ({
    usersLength: computed(() => store._userRows().length),
    usersDataTable: computed<ActeeDataTableDataConfiguration<UserTableRow>[]>(() =>
      store._userRows().map((row) => ({ id: row.id, data: row })),
    ),
  })),
  withMethods((store) => ({
    launchExport: (): void => {
      store._utilisateurStore.launchExport();
    },
    setSearchQuery: (query: string): void => {
      patchState(store, { searchQuery: query });
    },
    setPendingOnly: (pendingOnly: boolean): void => {
      patchState(store, { pendingOnly });
    },
    setSorting: (simpleSortCondition: {
      active: string;
      direction: SortDirection;
    }): void => {
      patchState(store, {
        sorts: [
          {
            id: 'simple',
            category: simpleSortCondition.active,
            direction: simpleSortCondition.direction,
            order: 0,
          },
        ],
      });
    },
    deleteSorting: (): void => {
      patchState(store, { sorts: [initialSortingCondition] });
    },
  })),
  withHooks((store) => ({
    onInit(): void {
      store._utilisateurStore.reload();
    },
  })),
);

export const OVERFLOW_COLOR = OVERFLOW_BADGE_COLOR;

function buildUserRow(user: AdminUser): UserTableRow {
  const opEntries = Object.entries(user.roles).filter(([key]) => key !== GLOBAL_ROLE_KEY);
  const sortedOps = opEntries
    .map(([opId, role]) => ({ opId, role, opLabel: role.opDetail?.nom ?? opId }))
    .sort((a, b) => a.opLabel.localeCompare(b.opLabel, 'fr', { sensitivity: 'base' }));

  const primary = sortedOps[0];
  const primaryRole: AdminUserRole | undefined = primary?.role;
  const globalRole = user.roles[GLOBAL_ROLE_KEY] ?? null;

  return {
    id: user.id,
    lastLoginAt: user.lastLoginAt,
    fullName: `${user.nom.toUpperCase()}, ${user.prenom}`,
    nom: user.nom,
    prenom: user.prenom,
    email: user.email,
    isPending: user.isPending,
    isActive: user.isActive,
    primaryOpLabel: primary?.opLabel ?? null,
    opsOverflowCount: Math.max(0, sortedOps.length - 1),
    primaryRoleLabel: getPrimaryRoleLabel(user, primaryRole, globalRole),
    primaryRoleColor: getPrimaryRoleColor(user, primaryRole, globalRole),
    rolesOverflowCount: Math.max(0, sortedOps.length - 1),
    opsOverflowTooltip: sortedOps
      .slice(1)
      .map((entry) => entry.opLabel)
      .join(', '),
    rolesOverflowTooltip: sortedOps
      .slice(1)
      .map((entry) => USER_ROLE_DISPLAY[entry.role.role]?.label ?? entry.role.role)
      .join(', '),
    opsSirens: `${sortedOps.map((op) => op.opId)}`,
    proconnectSiren: user.proconnectSiret
      ? Tools.getSirenFromSiret(user.proconnectSiret)
      : null,
    proconnectOrganisationName: user.apiEntrepriseNom,
    ...buildOrganisationStatus(user),
    cguAcceptedAt: user.cguAcceptedAt,
    nombreConnexions: user.nombreConnexions,
  };
}

function buildOrganisationStatus(
  user: AdminUser,
): Pick<UserTableRow, 'organisationStatusLabel' | 'organisationStatusColor'> {
  const display = user.apiEntrepriseStatut
    ? API_ENTREPRISE_STATUT_DISPLAY[user.apiEntrepriseStatut]
    : null;
  return {
    organisationStatusLabel: display?.label ?? null,
    organisationStatusColor: display?.color ?? null,
  };
}

function resolvePrimaryRoleDisplay(
  user: AdminUser,
  primaryRole: AdminUserRole | undefined,
  globalRole: AdminUserRole | null,
): { label: string; color: string } | null {
  if (user.isPending) {
    return { label: 'En attente validation', color: PENDING_BADGE_COLOR };
  }
  const role = primaryRole ?? globalRole;
  return role ? (USER_ROLE_DISPLAY[role.role] ?? null) : null;
}

function getPrimaryRoleLabel(
  user: AdminUser,
  primaryRole: AdminUserRole | undefined,
  globalRole: AdminUserRole | null,
): string | null {
  return resolvePrimaryRoleDisplay(user, primaryRole, globalRole)?.label ?? null;
}

function getPrimaryRoleColor(
  user: AdminUser,
  primaryRole: AdminUserRole | undefined,
  globalRole: AdminUserRole | null,
): string | null {
  return resolvePrimaryRoleDisplay(user, primaryRole, globalRole)?.color ?? null;
}
