import { UserRole } from '@domains/authentication/authentication.models';

export interface TeamPermissionRow {
  moduleLabel: string;
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface RevoqueAccessPayload {
  [param: string]: string | number | boolean;
  userId: string;
  role: UserRole;
  opId: string;
}
