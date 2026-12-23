import {
  GLOBAL_PERMISSIONS_KEY,
  PermissionAction,
  PermissionModule,
  UserPermissionsMap,
} from './authentication.models';

export function hasPermissions(
  permissions: UserPermissionsMap | null | undefined,
  module: PermissionModule,
  action: PermissionAction,
  opId: string | null | undefined,
): boolean {
  if (!permissions) return false;
  const globalActions = permissions[GLOBAL_PERMISSIONS_KEY]?.[module] ?? [];
  if (globalActions.includes(action)) return true;
  const opActions = opId ? (permissions[opId]?.[module] ?? []) : [];
  return opActions.includes(action);
}
