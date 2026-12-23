import {
  ModulePermissions,
  PermissionAction,
  PermissionModule,
} from '@domains/authentication/authentication.models';

export type RoleKey = string;

export interface UserPermissionsMatrixResponse {
  roles: Record<RoleKey, ModulePermissions>;
  modules: PermissionModule[];
  permissions: PermissionAction[];
}

export const EMPTY_USER_PERMISSIONS_MATRIX: UserPermissionsMatrixResponse = {
  roles: {},
  modules: [],
  permissions: [],
};
